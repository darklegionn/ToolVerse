import "./App.css";
import { useState } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import IntroSequence from "./features/onboarding/IntroSequence";
import HomePage from "./features/home/HomePage";
import AboutPage from "./features/home/AboutPage";
import DiscoverForm from "./features/onboarding/DiscoverForm";
import DomainPage from "./features/domain/DomainPage";
import DataAnalystPage from "./features/domain/DataAnalystPage";

const WelcomeIntroRoute = ({ onComplete }) => {
  const navigate = useNavigate();

  return (
    <IntroSequence
      onComplete={() => {
        onComplete();
        navigate('/', { replace: true });
      }}
    />
  );
};

function App() {
  const [introFinished, setIntroFinished] = useState(false);

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse") return;

    event.currentTarget.style.setProperty("--pointer-x", `${event.clientX}px`);
    event.currentTarget.style.setProperty("--pointer-y", `${event.clientY}px`);
    event.currentTarget.dataset.pointerActive = "true";
  };

  const handlePointerLeave = (event) => {
    delete event.currentTarget.dataset.pointerActive;
  };

  return (
    <BrowserRouter>
      <div className="App" onPointerMove={handlePointerMove} onPointerLeave={handlePointerLeave}>
        <div className="cursor-glow" aria-hidden="true" />
        <Routes>
          <Route path="/welcome" element={<WelcomeIntroRoute onComplete={() => setIntroFinished(true)} />} />
          <Route path="/" element={introFinished ? <HomePage /> : <IntroSequence onComplete={() => setIntroFinished(true)} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/discover" element={<DiscoverForm />} />
          <Route path="/domain/data-analyst" element={<DataAnalystPage />} />
          <Route path="/domain/:domainKey" element={<DomainPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
