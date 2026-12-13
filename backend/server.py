from fastapi import FastAPI, APIRouter, HTTPException, Request
from fastapi import Header, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import DuplicateKeyError, OperationFailure, PyMongoError
import hashlib
import hmac
import json
import asyncio
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Dict, List, Optional
import secrets
import uuid
from datetime import datetime, timezone
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ImportError:
    LlmChat = None
    UserMessage = None

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
_domain_seed_lock = asyncio.Lock()
_domain_seed_attempted = False

app = FastAPI()
api_router = APIRouter(prefix="/api")


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    education: str
    domain: Optional[str] = None
    level: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    education: str
    domain: str
    level: Optional[str] = None

class UserRegistration(BaseModel):
    user: User
    progress_token: str

class DataAnalystProgressUpdate(BaseModel):
    completed_lessons: List[str] = Field(default_factory=list)
    active_lesson_id: Optional[str] = None
    certification_status: Dict[str, str] = Field(default_factory=dict)
    skill_assessment: Dict[str, bool] = Field(default_factory=dict)

class ChatMessage(BaseModel):
    message: str
    domain: str
    session_id: str

class ChatResponse(BaseModel):
    response: str


def verify_buymeacoffee_signature(raw_body: bytes, secret: str, signature: str) -> bool:
    if len(signature) != 64:
        return False
    try:
        bytes.fromhex(signature)
    except ValueError:
        return False

    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature.lower())


@api_router.get("/")
async def root():
    return {"message": "Welcome to TOOL VERSE API"}


@api_router.post("/webhooks/buymeacoffee")
async def receive_buymeacoffee_webhook(
    request: Request,
    x_signature_sha256: Optional[str] = Header(default=None),
):
    secret = os.environ.get("BUYMEACOFFEE_WEBHOOK_SECRET", "").strip()
    if not secret:
        raise HTTPException(status_code=503, detail="Buy Me a Coffee webhook is not configured")

    raw_body = await request.body()
    if not x_signature_sha256 or not verify_buymeacoffee_signature(
        raw_body, secret, x_signature_sha256
    ):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    try:
        event = json.loads(raw_body)
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=400, detail="Webhook body must be valid JSON") from exc

    if not isinstance(event, dict):
        raise HTTPException(status_code=400, detail="Webhook event must be a JSON object")

    event_id = event.get("event_id")
    event_type = event.get("type")
    live_mode = event.get("live_mode")
    created = event.get("created")
    attempt = event.get("attempt")
    data = event.get("data")
    if (
        isinstance(event_id, bool) or not isinstance(event_id, int) or event_id < 1
        or not isinstance(event_type, str)
        or not isinstance(live_mode, bool)
        or isinstance(created, bool) or not isinstance(created, int)
        or isinstance(attempt, bool) or not isinstance(attempt, int) or attempt < 1
        or not isinstance(data, dict)
    ):
        raise HTTPException(status_code=400, detail="Webhook event envelope is invalid")

    if not live_mode:
        return {"status": "ignored", "reason": "test_event"}

    if event_type not in {"donation.created", "donation.refunded"}:
        return {"status": "ignored", "reason": "unsupported_event"}

    donation_id = data.get("id")
    if isinstance(donation_id, bool) or not isinstance(donation_id, int) or donation_id < 1:
        raise HTTPException(status_code=400, detail="Donation event is missing a valid payment ID")

    event_key = f"{event_type}:{donation_id}"
    event_document = {
        "_id": event_key,
        "provider": "buymeacoffee",
        "event_id": event_id,
        "type": event_type,
        "live_mode": live_mode,
        "created": created,
        "attempt": attempt,
        "payment_status": "refunded" if event_type == "donation.refunded" else "succeeded",
        "data": data,
        "received_at": datetime.now(timezone.utc),
    }

    try:
        result = await db.buymeacoffee_events.update_one(
            {"_id": event_key},
            {"$setOnInsert": event_document},
            upsert=True,
        )
    except DuplicateKeyError:
        return {"status": "duplicate"}
    except PyMongoError as exc:
        logger.error("Could not store Buy Me a Coffee webhook event: %s", type(exc).__name__)
        raise HTTPException(status_code=503, detail="Could not store webhook event") from exc

    return {"status": "processed" if result.upserted_id is not None else "duplicate"}


@api_router.post("/users", response_model=UserRegistration)
async def create_user(input: UserCreate):
    user_dict = input.model_dump()
    user_obj = User(**user_dict)
    progress_token = secrets.token_urlsafe(32)
    
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['progress_token_hash'] = hashlib.sha256(progress_token.encode()).hexdigest()
    
    try:
        await db.users.insert_one(doc)
    except OperationFailure as exc:
        logger.error("MongoDB rejected user insert (code %s)", exc.code)
        if exc.code == 8000:
            detail = "MongoDB authentication failed. Check the Atlas database user and MONGO_URL in backend/.env."
        else:
            detail = "MongoDB rejected the insert. Check the database user's permissions."
        raise HTTPException(status_code=503, detail=detail) from exc

    return UserRegistration(user=user_obj, progress_token=progress_token)

@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await db.users.find({}, {"_id": 0, "progress_token_hash": 0, "domain_progress": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users

def load_data_analyst_seed():
    seed_path = ROOT_DIR / 'data_analyst_seed.json'
    with seed_path.open(encoding='utf-8') as seed_file:
        content = json.load(seed_file)
    for resource in content["resources"]:
        resource.setdefault("domain", content["slug"])
        resource.setdefault("language", "English")
        resource.setdefault("lastVerified", None)
    return content

async def seed_data_analyst_content(content):
    global _domain_seed_attempted
    if _domain_seed_attempted:
        return

    async with _domain_seed_lock:
        if _domain_seed_attempted:
            return
        try:
            await asyncio.wait_for(
                db.domain_content.update_one(
                    {"slug": content["slug"]},
                    {"$setOnInsert": content},
                    upsert=True,
                ),
                timeout=2.0,
            )
        except (PyMongoError, asyncio.TimeoutError) as exc:
            logger.warning("Could not seed Data Analyst content into MongoDB: %s", type(exc).__name__)
        finally:
            _domain_seed_attempted = True

@api_router.get("/domains/data-analyst")
async def get_data_analyst_domain():
    content = load_data_analyst_seed()
    await seed_data_analyst_content(content)
    return content

@api_router.get("/domains/data-analyst/roadmap")
async def get_data_analyst_roadmap():
    content = load_data_analyst_seed()
    await seed_data_analyst_content(content)
    return content["roadmap"]

@api_router.get("/domains/data-analyst/resources")
async def get_data_analyst_resources(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    provider: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    cost_type: Optional[str] = Query(default=None),
):
    content = load_data_analyst_seed()
    await seed_data_analyst_content(content)
    resources = [
        {
            **resource,
            "domain": content["slug"],
            "language": resource.get("language", "English"),
            "lastVerified": resource.get("lastVerified"),
        }
        for resource in content["resources"]
    ]

    def matches(resource):
        if category and resource["category"].casefold() != category.casefold():
            return False
        if provider and provider.casefold() not in resource["provider"].casefold():
            return False
        if level and level.casefold() not in resource["level"].casefold():
            return False
        if cost_type and cost_type.casefold() not in resource["costType"].casefold():
            return False
        if search:
            searchable = " ".join([
                resource["title"], resource["description"], resource["provider"],
                resource["category"], *resource["skills"],
            ])
            if search.casefold() not in searchable.casefold():
                return False
        return True

    return [resource for resource in resources if matches(resource)]

@api_router.get("/domains/data-analyst/certifications")
async def get_data_analyst_certifications():
    content = load_data_analyst_seed()
    await seed_data_analyst_content(content)
    return content["certifications"]

async def require_progress_access(user_id: str, authorization: Optional[str]):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="A learner progress token is required")

    token = authorization.removeprefix("Bearer ").strip()
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "progress_token_hash": 1})
    if not user:
        raise HTTPException(status_code=404, detail="Learner profile not found")

    stored_hash = user.get("progress_token_hash", "")
    provided_hash = hashlib.sha256(token.encode()).hexdigest()
    if not stored_hash or not hmac.compare_digest(stored_hash, provided_hash):
        raise HTTPException(status_code=403, detail="Learner progress token is invalid")

@api_router.get("/users/{user_id}/progress/data-analyst")
async def get_data_analyst_progress(user_id: str, authorization: Optional[str] = Header(default=None)):
    await require_progress_access(user_id, authorization)
    user = await db.users.find_one(
        {"id": user_id},
        {"_id": 0, "domain_progress.data_analyst": 1},
    )
    return user.get("domain_progress", {}).get("data_analyst", {
        "completed_lessons": [],
        "active_lesson_id": None,
        "certification_status": {},
        "skill_assessment": {},
        "updated_at": None,
    })

@api_router.put("/users/{user_id}/progress/data-analyst")
async def update_data_analyst_progress(
    user_id: str,
    progress: DataAnalystProgressUpdate,
    authorization: Optional[str] = Header(default=None),
):
    await require_progress_access(user_id, authorization)
    content = load_data_analyst_seed()
    lesson_lookup = {
        lesson["id"]: lesson
        for stage in content["roadmap"]
        for module in stage["modules"]
        for lesson in module["lessons"]
    }
    completed = set(progress.completed_lessons)
    unknown_lessons = completed.difference(lesson_lookup)
    if unknown_lessons:
        raise HTTPException(status_code=422, detail="Progress contains an unknown lesson")

    for lesson_id in completed:
        missing_prerequisites = set(lesson_lookup[lesson_id]["prerequisites"]).difference(completed)
        if missing_prerequisites:
            raise HTTPException(status_code=422, detail="Complete lesson prerequisites before marking this lesson complete")

    if progress.active_lesson_id and progress.active_lesson_id not in lesson_lookup:
        raise HTTPException(status_code=422, detail="Active lesson is not part of the Data Analyst curriculum")

    certification_ids = {certification["id"] for certification in content["certifications"]}
    if set(progress.certification_status).difference(certification_ids):
        raise HTTPException(status_code=422, detail="Progress contains an unknown certification")
    allowed_certification_statuses = {"planned", "in-progress", "earned"}
    if any(status not in allowed_certification_statuses for status in progress.certification_status.values()):
        raise HTTPException(status_code=422, detail="Certification status must be planned, in-progress, or earned")
    assessment_ids = {item["id"] for item in content["skillAssessment"]}
    if set(progress.skill_assessment).difference(assessment_ids):
        raise HTTPException(status_code=422, detail="Progress contains an unknown skill assessment")

    updated_at = datetime.now(timezone.utc).isoformat()
    record = {
        "completed_lessons": sorted(completed),
        "active_lesson_id": progress.active_lesson_id,
        "certification_status": progress.certification_status,
        "skill_assessment": progress.skill_assessment,
        "updated_at": updated_at,
    }
    try:
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"domain_progress.data_analyst": record}},
        )
    except PyMongoError as exc:
        logger.error("Could not save Data Analyst progress: %s", type(exc).__name__)
        raise HTTPException(status_code=503, detail="Could not save progress to MongoDB") from exc

    return record

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(chat_msg: ChatMessage):
    if LlmChat is None or UserMessage is None:
        raise HTTPException(
            status_code=503,
            detail="AI chat integration is not installed",
        )

    try:
        system_message = f"""You are a helpful career guidance assistant for TOOL VERSE platform.
The user is interested in {chat_msg.domain}.
Provide concise, practical advice about career paths, learning resources, tools, and roadmaps.
Be encouraging and specific. Keep responses under 200 words."""
        
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=chat_msg.session_id,
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=chat_msg.message)
        response = await chat.send_message(user_message)
        
        return ChatResponse(response=response)
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to get AI response")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()