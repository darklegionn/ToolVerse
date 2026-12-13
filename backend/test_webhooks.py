import asyncio
import hashlib
import hmac
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "toolverse_test")

import server


TEST_SECRET = "webhook-test-secret"


class FakeCollection:
    def __init__(self):
        self.documents = {}

    async def update_one(self, query, update, upsert):
        event_key = query["_id"]
        if event_key in self.documents:
            return SimpleNamespace(upserted_id=None)
        self.documents[event_key] = update["$setOnInsert"]
        return SimpleNamespace(upserted_id=event_key)


class BuyMeACoffeeWebhookTests(unittest.TestCase):
    def setUp(self):
        self.collection = FakeCollection()
        self.database_patcher = patch.object(
            server, "db", SimpleNamespace(buymeacoffee_events=self.collection)
        )
        self.database_patcher.start()
        self.environment_patcher = patch.dict(
            os.environ, {"BUYMEACOFFEE_WEBHOOK_SECRET": TEST_SECRET}
        )
        self.environment_patcher.start()

    def tearDown(self):
        self.environment_patcher.stop()
        self.database_patcher.stop()

    def send_event(self, event, secret=TEST_SECRET):
        body = json.dumps(event, separators=(",", ":")).encode("utf-8")
        signature = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
        return self.send_raw(body, signature)

    def send_raw(self, body, signature):
        messages = []
        delivered = False

        async def receive():
            nonlocal delivered
            if delivered:
                return {"type": "http.disconnect"}
            delivered = True
            return {"type": "http.request", "body": body, "more_body": False}

        async def send(message):
            messages.append(message)

        scope = {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.3"},
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/api/webhooks/buymeacoffee",
            "raw_path": b"/api/webhooks/buymeacoffee",
            "query_string": b"",
            "headers": [
                (b"content-type", b"application/json"),
                (b"x-signature-sha256", signature.encode("ascii")),
            ],
            "server": ("testserver", 80),
            "client": ("127.0.0.1", 12345),
            "root_path": "",
        }
        asyncio.run(server.app(scope, receive, send))
        response_start = next(
            message for message in messages if message["type"] == "http.response.start"
        )
        response_body = b"".join(
            message.get("body", b"")
            for message in messages
            if message["type"] == "http.response.body"
        )
        return response_start["status"], json.loads(response_body)

    @staticmethod
    def donation_event(event_type="donation.created", live_mode=True, donation_id=98765):
        return {
            "event_id": 1234,
            "type": event_type,
            "live_mode": live_mode,
            "created": 1719825600,
            "attempt": 1,
            "data": {"id": donation_id, "status": "succeeded", "amount": 15.0},
        }

    def test_bad_signature_is_rejected_without_storage(self):
        event = self.donation_event()
        body = json.dumps(event, separators=(",", ":")).encode("utf-8")
        status, response = self.send_raw(body, "0" * 64)

        self.assertEqual((status, response["detail"]), (401, "Invalid webhook signature"))
        self.assertEqual(self.collection.documents, {})

    def test_created_event_is_stored_once_across_retries(self):
        status, response = self.send_event(self.donation_event())
        self.assertEqual((status, response["status"]), (200, "processed"))

        retry = self.donation_event()
        retry["event_id"] = 1235
        retry["attempt"] = 2
        status, response = self.send_event(retry)

        self.assertEqual((status, response["status"]), (200, "duplicate"))
        self.assertEqual(len(self.collection.documents), 1)
        self.assertEqual(
            self.collection.documents["donation.created:98765"]["payment_status"],
            "succeeded",
        )

    def test_refund_is_stored_as_a_distinct_idempotent_event(self):
        self.send_event(self.donation_event())
        refund = self.donation_event("donation.refunded")
        refund["data"]["status"] = "refunded"
        refund["data"]["refunded"] = "true"
        status, response = self.send_event(refund)

        self.assertEqual((status, response["status"]), (200, "processed"))
        self.assertEqual(
            self.collection.documents["donation.refunded:98765"]["payment_status"],
            "refunded",
        )

        refund["event_id"] = 1235
        refund["attempt"] = 2
        status, response = self.send_event(refund)
        self.assertEqual((status, response["status"]), (200, "duplicate"))
        self.assertEqual(len(self.collection.documents), 2)

    def test_dashboard_test_event_is_acknowledged_but_not_stored(self):
        status, response = self.send_event(self.donation_event(live_mode=False))

        self.assertEqual((status, response["status"]), (200, "ignored"))
        self.assertEqual(response["reason"], "test_event")
        self.assertEqual(self.collection.documents, {})

    def test_missing_secret_fails_closed(self):
        with patch.dict(os.environ, {"BUYMEACOFFEE_WEBHOOK_SECRET": ""}):
            status, response = self.send_event(self.donation_event())

        self.assertEqual(
            (status, response["detail"]),
            (503, "Buy Me a Coffee webhook is not configured"),
        )
        self.assertEqual(self.collection.documents, {})


if __name__ == "__main__":
    unittest.main()
