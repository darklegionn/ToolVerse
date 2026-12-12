import { motion } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const IntroSequence = ({ onComplete: onCompleteCallback }) => {
  const navigate = useNavigate();
  const onComplete = useCallback(() => {
    if (onCompleteCallback) onCompleteCallback();
    else navigate('/', { replace: true });
  }, [navigate, onCompleteCallback]);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showToolVerse, setShowToolVerse] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [fadeOut, setFadeOut] = useState(false);

  const quote = "A platform to guide students from confusion to clarity.";

  useEffect(() => {
    const welcomeTimer = setTimeout(() => setShowWelcome(true), 300);
    const toolVerseTimer = setTimeout(() => setShowToolVerse(true), 1300);
    const typingTimer = setTimeout(() => setShowTyping(true), 2300);
    
    return () => {
      clearTimeout(welcomeTimer);
      clearTimeout(toolVerseTimer);
      clearTimeout(typingTimer);
    };
  }, []);

  useEffect(() => {
    if (!showTyping) return;

    let currentIndex = 0;
    const typingInterval = setInterval(() => {
      if (currentIndex <= quote.length) {
        setTypedText(quote.substring(0, currentIndex));
        currentIndex++;
      } else {
        clearInterval(typingInterval);
        setTimeout(() => {
          setFadeOut(true);
          setTimeout(() => {
            onComplete();
          }, 1000);
        }, 2000);
      }
    }, 50);

    return () => clearInterval(typingInterval);
  }, [showTyping, onComplete]);

  return (
    <motion.div
      data-testid="intro-sequence"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050505]"
      animate={{ opacity: fadeOut ? 0 : 1 }}
      transition={{ duration: 1 }}
    >
      <div className="text-center px-6">
        <motion.div
          data-testid="welcome-text"
          initial={{ opacity: 0 }}
          animate={{ opacity: showWelcome ? 1 : 0 }}
          transition={{ duration: 1 }}
          className="mb-8 text-sm font-medium uppercase tracking-[0.2em] text-[#A3A3A3] sm:text-base"
          style={{ fontFamily: "'IBM Plex Mono', monospace" }}
        >
          Welcome to
        </motion.div>

        <motion.h1
          data-testid="toolverse-title"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ 
            opacity: showToolVerse ? 1 : 0,
            scale: showToolVerse ? 1 : 1.05
          }}
          transition={{ duration: 0.8 }}
          className="mb-4 text-5xl font-black uppercase leading-none tracking-tighter text-white sm:text-7xl lg:text-[8vw]"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          <span>TOOL</span>{' '}
          <motion.span
            animate={{ color: showTyping ? ['#f6d0d0', '#ff3300'] : '#f6d0d0' }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
          >
            VERSE
          </motion.span>
        </motion.h1>

        {showTyping && (
          <motion.p
            data-testid="typing-quote"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="mx-auto max-w-2xl font-mono text-sm text-[#A3A3A3] sm:text-base"
            style={{ fontFamily: "'IBM Plex Mono', monospace" }}
          >
            <span className="mx-auto mb-7 mt-6 block h-px w-20 bg-[#FF3300]" aria-hidden="true" />
            {typedText}
            <span className="animate-pulse text-[#FF3300]">|</span>
          </motion.p>
        )}
      </div>
    </motion.div>
  );
};

export default IntroSequence;
