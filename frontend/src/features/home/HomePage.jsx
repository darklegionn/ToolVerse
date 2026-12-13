import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Coffee, Compass, Download, LockKeyhole, MessageSquareText, ShieldCheck, Trash2, UserCheck, Wrench, X } from 'lucide-react';
import { domainData } from '../../data/domainData';
import './HomePage.css';

const dataDeletionEmail = 'mailto:skshahnawazhussain348@gmail.com?subject=Toolverse%20Data%20Deletion%20Request';
const usefulTools = Object.entries(domainData).flatMap(([domainKey, domain]) =>
  (domain.tools || []).map((tool) => ({ ...tool, domain: domain.name || domainKey, category: tool.type || 'Other' }))
);
const generalUsefulTools = [
  { name: 'Sejda PDF Editor', description: 'Edit, merge, split, compress, and convert PDF files online.', type: 'PDF & Documents', category: 'PDF & Documents', domain: 'General', url: 'https://www.sejda.com/pdf-editor' },
  { name: 'Ninite', description: 'Choose common Windows applications and create an installer to set them up together.', type: 'PC Setup', category: 'PC Setup', domain: 'General', url: 'https://ninite.com/' },
  { name: 'Microsoft PowerToys', description: 'A collection of Windows utilities for everyday workflows and productivity.', type: 'System Utilities', category: 'System Utilities', domain: 'General', url: 'https://learn.microsoft.com/en-us/windows/powertoys/' },
  { name: 'Photopea', description: 'Edit images and layered design files in your browser.', type: 'Design', category: 'Design', domain: 'General', url: 'https://www.photopea.com/' },
  { name: 'Canva', description: 'Create presentations, posters, and visual designs with browser-based templates.', type: 'Design', category: 'Design', domain: 'General', url: 'https://www.canva.com/' },
  { name: 'Excalidraw', description: 'Draw simple diagrams and sketches on a collaborative whiteboard.', type: 'Diagrams & Whiteboards', category: 'Diagrams & Whiteboards', domain: 'General', url: 'https://excalidraw.com/' },
  { name: 'diagrams.net', description: 'Create flowcharts, network diagrams, and other visual diagrams.', type: 'Diagrams & Whiteboards', category: 'Diagrams & Whiteboards', domain: 'General', url: 'https://app.diagrams.net/' },
  { name: 'Notion', description: 'Organize notes, tasks, and project documentation in one workspace.', type: 'Productivity', category: 'Productivity', domain: 'General', url: 'https://www.notion.so/' },
  { name: 'Google Drive', description: 'Store, organize, and share files and collaborative documents.', type: 'Productivity', category: 'Productivity', domain: 'General', url: 'https://drive.google.com/' },
  { name: 'GitHub', description: 'Host code repositories and collaborate on software projects.', type: 'Software Development', category: 'Software Development', domain: 'General', url: 'https://github.com/' },
  { name: 'VS Code for the Web', description: 'Browse and make lightweight code changes in a browser-based editor.', type: 'Software Development', category: 'Software Development', domain: 'General', url: 'https://vscode.dev/' },
  { name: 'Replit', description: 'Write and run code in an online development environment.', type: 'Software Development', category: 'Software Development', domain: 'General', url: 'https://replit.com/' },
  { name: 'StackBlitz', description: 'Start and run web development projects in your browser.', type: 'Software Development', category: 'Software Development', domain: 'General', url: 'https://stackblitz.com/' },
  { name: 'JSON Formatter', description: 'Format and inspect JSON data while debugging APIs and configuration.', type: 'Developer Utilities', category: 'Developer Utilities', domain: 'General', url: 'https://jsonformatter.org/' },
  { name: 'Google Colab', description: 'Run Python notebooks in your browser for data analysis and experiments.', type: 'Data & AI', category: 'Data & AI', domain: 'General', url: 'https://colab.research.google.com/' },
];
const allUsefulTools = [...generalUsefulTools, ...usefulTools];
const jobPortals = [
  { name: 'LinkedIn Jobs', site: 'linkedin.com/jobs' },
  { name: 'Indeed', site: 'indeed.com/jobs' },
  { name: 'Glassdoor', site: 'glassdoor.com/Job' },
  { name: 'Wellfound', site: 'wellfound.com/jobs' },
  { name: 'Naukri', site: 'naukri.com' },
  { name: 'Internshala', site: 'internshala.com' },
  { name: 'Foundit', site: 'foundit.in' },
];

const floatingWords = [
  { text: 'ARTIFICIAL INTELLIGENCE', color: 'red', left: '7%', top: '10%', delay: '-2s' },
  { text: 'CYBER SECURITY', color: 'white', left: '76%', top: '17%', delay: '-8s' },
  { text: 'DATA SCIENCE', color: 'red', left: '16%', top: '35%', delay: '-5s' },
  { text: 'WEB DEVELOPMENT', color: 'white', left: '78%', top: '48%', delay: '-11s' },
  { text: 'UI / UX DESIGN', color: 'white', left: '8%', top: '68%', delay: '-14s' },
  { text: 'CLOUD COMPUTING', color: 'red', left: '74%', top: '77%', delay: '-4s' },
  { text: 'DEVOPS', color: 'white', left: '30%', top: '90%', delay: '-10s' },
  { text: 'SOFTWARE ENGINEERING', color: 'red', left: '53%', top: '8%', delay: '-7s' },
];

const privacyFeatures = [
  {
    number: '01',
    title: 'We Never Sell Your Data',
    description: 'The current Toolverse app does not sell learner profile or progress information.',
    Icon: ShieldCheck,
  },
  {
    number: '02',
    title: 'Know What Is Stored',
    description: 'Creating a profile stores your name, email, education, domain, and optional level in the app database. Data Analyst progress is stored with your learner record.',
    Icon: LockKeyhole,
  },
  {
    number: '03',
    title: 'AI Mentor Transparency',
    description: 'Messages you send to the AI mentor, along with your selected domain, are processed by OpenAI to generate a response. Avoid sharing sensitive information in chats.',
    Icon: UserCheck,
  },
  {
    number: '04',
    title: 'You Have Control',
    description: 'There is no self-service deletion feature yet. Email us to request deletion of your server-stored learner profile and progress.',
    Icon: Trash2,
  },
];

const HomePage = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolSearch, setToolSearch] = useState('');
  const [toolDomain, setToolDomain] = useState('');
  const [toolCategory, setToolCategory] = useState('All categories');
  const [jobSearchOpen, setJobSearchOpen] = useState(false);
  const [jobDomain, setJobDomain] = useState(Object.keys(domainData)[0] || '');
  const [jobRole, setJobRole] = useState('');
  const [jobExperience, setJobExperience] = useState('0');
  const [jobSearchSubmitted, setJobSearchSubmitted] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPrivacyOpen(false);
        setSuggestionOpen(false);
        setToolsOpen(false);
        setJobSearchOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = privacyOpen || suggestionOpen || toolsOpen || jobSearchOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [privacyOpen, suggestionOpen, toolsOpen, jobSearchOpen]);

  const suggestionEmail = `mailto:skshahnawazhussain348@gmail.com?subject=${encodeURIComponent('Toolverse improvement suggestion')}&body=${encodeURIComponent(suggestion.trim())}`;
  const selectedJobDomain = domainData[jobDomain]?.name || jobDomain;
  const experienceTerms = jobExperience === '0'
    ? 'internship OR fresher OR entry level OR 0 years experience'
    : jobExperience === '4+'
      ? '4+ years experience OR 5 years experience OR senior'
      : `${jobExperience} years experience OR ${jobExperience}+ years experience`;
  const jobQuery = `${jobRole.trim() || selectedJobDomain} (${experienceTerms})`;
  const portalSearchUrl = (site) => `https://www.google.com/search?q=${encodeURIComponent(`${jobQuery} site:${site}`)}`;
  const allPortalsSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${jobQuery} (${jobPortals.map(({ site }) => `site:${site}`).join(' OR ')})`)}`;
  const toolDomains = ['General', ...[...new Set(allUsefulTools.map((tool) => tool.domain))].filter((domain) => domain !== 'General').sort()];
  const toolCategories = [...new Set(allUsefulTools.map((tool) => tool.category))].sort();
  const filteredUsefulTools = allUsefulTools.filter((tool) =>
    Boolean(toolDomain) && tool.domain === toolDomain &&
    (toolCategory === 'All categories' || tool.category === toolCategory) &&
    `${tool.name} ${tool.description} ${tool.category} ${tool.domain}`.toLowerCase().includes(toolSearch.trim().toLowerCase())
  );
  const groupedUsefulTools = filteredUsefulTools.reduce((groups, tool) => {
    if (!groups[tool.domain]) groups[tool.domain] = [];
    groups[tool.domain].push(tool);
    return groups;
  }, {});
  const globalToolSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${toolSearch.trim()} software tools websites`)}`;

  return (
    <div data-testid="home-page" className="min-h-screen flex flex-col bg-transparent text-white relative overflow-hidden">
      {/* Header */}
      <header className="relative z-30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <h1
            data-testid="home-logo"
            className="text-2xl sm:text-3xl font-black tracking-tighter uppercase text-white cursor-pointer"
            style={{ fontFamily: "'Outfit', sans-serif" }}
            onClick={() => navigate('/')}
          >
            TOOL VERSE
          </h1>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Search internships and jobs"
              onClick={() => {
                setMenuOpen(false);
                setJobSearchSubmitted(false);
                setJobSearchOpen(true);
              }}
              className="home-quick-link"
            >
              <BriefcaseBusiness size={16} aria-hidden="true" />
              <span>Search Internships</span>
            </button>
            <button
              type="button"
              aria-label="Open useful tools"
              onClick={() => setToolsOpen(true)}
              className="home-quick-link"
            >
              <Wrench size={16} aria-hidden="true" />
              <span>Useful Tools</span>
            </button>
            <div ref={menuRef} className="relative">
              <button
                type="button"
                data-testid="navigation-menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-controls="navigation-menu"
                onClick={() => setMenuOpen((open) => !open)}
                className="home-menu-button"
              >
                <span />
                <span />
                <span />
              </button>

              {menuOpen && (
                <div id="navigation-menu" className="home-navigation-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/about');
                    }}
                  >
                    About Us
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setPrivacyOpen(true);
                    }}
                  >
                    <ShieldCheck size={16} aria-hidden="true" />
                    Data Privacy &amp; Trust
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setSuggestionOpen(true);
                    }}
                  >
                    <MessageSquareText size={16} aria-hidden="true" />
                    Suggest an Improvement
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="home-floating-words" aria-hidden="true">
        {floatingWords.map((word) => (
          <span
            key={word.text}
            className={`home-floating-word home-floating-word--${word.color}`}
            style={{ left: word.left, top: word.top, animationDelay: word.delay }}
          >
            {word.text}
          </span>
        ))}
      </div>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-12" style={{ minHeight: 'calc(100vh - 73px)' }}>
        <div className="relative isolate w-full max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="relative z-10 text-center"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-xs sm:text-sm font-mono tracking-[0.3em] uppercase text-[#A3A3A3] mb-6"
            >
              Your Career Starts Here
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.7 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase leading-[0.95] mb-8"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              From Confusion
              <br />
              <span className="text-[#FF3030]">To Clarity</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="text-sm sm:text-base text-[#A3A3A3] font-mono max-w-2xl mx-auto mb-12 leading-relaxed"
            >
              Discover your ideal tech career domain with curated roadmaps, courses, tools, and an AI mentor to guide you every step of the way.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="flex flex-col items-center justify-center gap-3"
            >
              <div className="flex flex-col items-center justify-center gap-3">
                <button
                  data-testid="discover-domain-btn"
                  onClick={() => navigate('/discover')}
                  className="discover-domain-button group flex items-center gap-3 bg-white text-black font-bold uppercase tracking-widest px-10 py-4 hover:bg-[#FF3030] hover:text-white transition-all duration-300 cursor-pointer"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  <Compass size={20} />
                  Let's Discover My Domain
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <a
                  data-testid="offline-app-install-btn"
                  href="https://drive.google.com/file/d/16eJ1mifZmyRmqO4wrVkGAfk_eIlxQCxd/view?usp=drive_link"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 border border-white/30 bg-transparent px-4 py-2 font-mono text-xs text-white transition-colors hover:border-white hover:bg-white/5 cursor-pointer"
                  style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                >
                  <Download size={16} />
                  Download Offline App
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/10 px-6 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <button
            data-testid="nav-about"
            onClick={() => navigate('/about')}
            className="border-b border-transparent py-2 text-xs uppercase tracking-[0.18em] text-[#A3A3A3] transition-colors hover:border-[#FF3300] hover:text-[#FF3300] cursor-pointer"
            style={{ fontFamily: "'IBM Plex Mono', monospace" }}
          >
            About Us
          </button>
          <a
            data-testid="buy-me-a-coffee"
            href="https://buymeacoffee.com/tool.verse"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 bg-[#FFDD00] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#111] transition-colors hover:bg-[#FFE766]"
          >
            <Coffee size={16} aria-hidden="true" />
            Buy Me a Coffee
          </a>
        </div>
      </footer>

      {privacyOpen && (
        <div className="privacy-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPrivacyOpen(false);
        }}>
          <section
            id="data-privacy"
            aria-labelledby="privacy-heading"
            role="dialog"
            aria-modal="true"
            className="privacy-modal"
          >
            <div className="privacy-modal-header">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF7652]">Data Privacy &amp; Trust</p>
                <h2
                  id="privacy-heading"
                  className="text-2xl font-black uppercase tracking-tight sm:text-3xl"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Your Privacy. <span className="text-[#FF3030]">Our Priority.</span>
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close data privacy and trust"
                className="privacy-modal-close"
                onClick={() => setPrivacyOpen(false)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="privacy-modal-content">
              <p className="mb-8 text-sm leading-7 text-[#A3A3A3] sm:text-base">
                We aim to be transparent about the information Toolverse collects, where it is stored, and when it is sent to an AI provider. Here is what the current app does with your data.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {privacyFeatures.map(({ number, title, description, Icon }) => (
                  <article
                    key={number}
                    className="border border-white/10 bg-white/[0.02] p-5 transition-colors duration-200 hover:border-[#FF3030]/40 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs tracking-widest text-[#FF7652]">{number}</span>
                      <Icon size={20} className="text-[#FF7652]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-sm font-bold uppercase tracking-wide text-white">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-[#A3A3A3]">{description}</p>
                  </article>
                ))}
              </div>

              <div className="mt-8 border border-[#FF3030]/25 bg-white/[0.03] p-6">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
                  <div className="max-w-2xl">
                    <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-[#FF7652]">Data deletion requests</p>
                    <h3
                      className="text-2xl font-black uppercase tracking-tight"
                      style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                      Your Data. Your Choice.
                    </h3>
                    <p className="mt-4 text-sm leading-6 text-[#A3A3A3]">
                      To request deletion of your server-stored learner profile and progress, contact us by email. There is no in-app deletion workflow yet, so requests must be made directly.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-start gap-4">
                    <a
                      href={dataDeletionEmail}
                      className="break-all font-mono text-sm text-white transition-colors hover:text-[#FF7652]"
                    >
                      skshahnawazhussain348@gmail.com
                    </a>
                    <a
                      href={dataDeletionEmail}
                      className="inline-flex min-h-11 items-center gap-2 bg-white px-5 py-3 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#FF3030] hover:text-white"
                    >
                      Request Data Deletion <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              <p className="mt-8 text-center font-mono text-xs tracking-wide text-[#A3A3A3]">
                Your privacy is not a feature. It&apos;s a responsibility.
              </p>
            </div>
          </section>
        </div>
      )}

      {suggestionOpen && (
        <div className="privacy-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSuggestionOpen(false);
        }}>
          <section
            aria-labelledby="suggestion-heading"
            role="dialog"
            aria-modal="true"
            className="suggestion-modal"
          >
            <div className="privacy-modal-header">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF7652]">Help us improve</p>
                <h2 id="suggestion-heading" className="text-2xl font-black uppercase tracking-tight sm:text-3xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Share your suggestion
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close suggestion form"
                className="privacy-modal-close"
                onClick={() => setSuggestionOpen(false)}
              >
                <X size={22} />
              </button>
            </div>
            <form className="privacy-modal-content" onSubmit={(event) => event.preventDefault()}>
              <label htmlFor="improvement-suggestion" className="mb-3 block text-sm leading-6 text-[#A3A3A3]">
                What should we add, change, or make easier?
              </label>
              <textarea
                id="improvement-suggestion"
                required
                minLength={5}
                maxLength={3000}
                rows={6}
                value={suggestion}
                onChange={(event) => setSuggestion(event.target.value)}
                placeholder="Share your idea..."
                className="w-full resize-y border border-white/15 bg-white/[0.03] p-4 text-sm leading-6 text-white placeholder:text-[#777] focus:border-[#FF7652] focus:outline-none"
              />
              <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs text-[#888]">Your email app will open with the suggestion ready to send.</p>
                <a
                  href={suggestion.trim().length >= 5 ? suggestionEmail : undefined}
                  onClick={(event) => {
                    if (suggestion.trim().length < 5) event.preventDefault();
                    else setSuggestionOpen(false);
                  }}
                  aria-disabled={suggestion.trim().length < 5}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${suggestion.trim().length >= 5 ? 'bg-white text-black hover:bg-[#FF3030] hover:text-white' : 'cursor-not-allowed bg-white/10 text-white/40'}`}
                >
                  Prepare Suggestion <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </form>
          </section>
        </div>
      )}

      {toolsOpen && (
        <div className="privacy-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setToolsOpen(false);
        }}>
          <section aria-labelledby="useful-tools-heading" role="dialog" aria-modal="true" className="suggestion-modal">
            <div className="privacy-modal-header">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF7652]">Toolverse directory</p>
                <h2 id="useful-tools-heading" className="text-2xl font-black uppercase tracking-tight sm:text-3xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Useful Tools
                </h2>
              </div>
              <button type="button" aria-label="Close useful tools" className="privacy-modal-close" onClick={() => setToolsOpen(false)}>
                <X size={22} />
              </button>
            </div>
            <div className="privacy-modal-content">
              <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <label htmlFor="useful-tools-search" className="block text-xs uppercase tracking-widest text-[#A3A3A3] sm:col-span-3">Find a tool
                  <input id="useful-tools-search" type="search" value={toolSearch} onChange={(event) => setToolSearch(event.target.value)} placeholder="Search tools..." className="mt-2 w-full border border-white/15 bg-white/[0.03] p-3 text-sm normal-case tracking-normal text-white placeholder:text-[#777] focus:border-[#FF7652] focus:outline-none" />
                </label>
                <div className="sm:col-span-3">
                  <p className="mb-2 text-xs uppercase tracking-widest text-[#A3A3A3]">Choose a domain</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Filter useful tools by domain">
                    {toolDomains.map((domain) => (
                      <button key={domain} type="button" aria-pressed={toolDomain === domain} onClick={() => setToolDomain(domain)} className={`border px-3 py-2 text-[11px] uppercase tracking-wider transition-colors ${toolDomain === domain ? 'border-[#FF7652] bg-[#FF7652]/10 text-white' : 'border-white/15 text-[#A3A3A3] hover:border-white/40 hover:text-white'}`}>
                        {domain}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-[#777]">General includes cross-domain websites and software such as Sejda, Ninite, and Photopea.</p>
                </div>
                <label className="block text-xs uppercase tracking-widest text-[#A3A3A3] sm:col-span-3">Category
                  <select value={toolCategory} onChange={(event) => setToolCategory(event.target.value)} className="mt-2 w-full border border-white/15 bg-[#111] p-3 text-sm normal-case tracking-normal text-white focus:border-[#FF7652] focus:outline-none">
                    <option>All categories</option>
                    {toolCategories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>
              </div>
              <a
                href={toolSearch.trim() ? globalToolSearchUrl : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!toolSearch.trim()}
                className={`mb-5 inline-flex min-h-11 items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${toolSearch.trim() ? 'bg-[#FF3030] text-white hover:bg-[#FF7652]' : 'cursor-not-allowed bg-white/10 text-white/40'}`}
              >
                Search the web for this tool <ArrowRight size={15} aria-hidden="true" />
              </a>
              {Object.entries(groupedUsefulTools).map(([domain, tools]) => (
                <section key={domain} className="mb-7 last:mb-0">
                  <div className="mb-3 flex items-baseline justify-between border-b border-white/10 pb-2">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-white">{domain}</h3>
                    <span className="text-[10px] uppercase tracking-widest text-[#888]">{tools.length} {tools.length === 1 ? 'tool' : 'tools'}</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {tools.map((tool) => (
                      <a key={`${tool.domain}-${tool.name}-${tool.url}`} href={tool.url} target="_blank" rel="noopener noreferrer" className="border border-white/10 p-4 transition-colors hover:border-[#FF7652]">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-bold text-white">{tool.name}</h4>
                          <ArrowRight size={15} className="shrink-0 text-[#FF7652]" aria-hidden="true" />
                        </div>
                        <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">{tool.description}</p>
                        <p className="mt-3 text-[10px] uppercase tracking-widest text-[#FF7652]">{tool.category}</p>
                      </a>
                    ))}
                  </div>
                </section>
              ))}
              {!toolDomain && <p className="border border-white/10 p-4 text-sm text-[#A3A3A3]">Choose a domain to see its tools and websites.</p>}
              {toolDomain && filteredUsefulTools.length === 0 && <p className="border border-white/10 p-4 text-sm text-[#A3A3A3]">No tools match your search in {toolDomain}.</p>}
            </div>
          </section>
        </div>
      )}

      {jobSearchOpen && (
        <div className="privacy-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setJobSearchOpen(false);
        }}>
          <section
            aria-labelledby="job-search-heading"
            role="dialog"
            aria-modal="true"
            className="suggestion-modal"
          >
            <div className="privacy-modal-header">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF7652]">Search across job portals</p>
                <h2 id="job-search-heading" className="text-2xl font-black uppercase tracking-tight sm:text-3xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Find internships &amp; jobs
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close job search"
                className="privacy-modal-close"
                onClick={() => setJobSearchOpen(false)}
              >
                <X size={22} />
              </button>
            </div>
            <div className="privacy-modal-content">
              <form onSubmit={(event) => { event.preventDefault(); setJobSearchSubmitted(true); }} className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs uppercase tracking-widest text-[#A3A3A3]">
                  Domain
                  <select value={jobDomain} onChange={(event) => setJobDomain(event.target.value)} className="mt-2 w-full border border-white/15 bg-[#111] p-3 text-sm normal-case tracking-normal text-white focus:border-[#FF7652] focus:outline-none">
                    {Object.entries(domainData).map(([key, domain]) => <option key={key} value={key}>{domain.name || key}</option>)}
                  </select>
                </label>
                <label className="block text-xs uppercase tracking-widest text-[#A3A3A3]">
                  Job role (optional)
                  <input value={jobRole} onChange={(event) => setJobRole(event.target.value)} maxLength={100} placeholder="e.g. Data Analyst" className="mt-2 w-full border border-white/15 bg-white/[0.03] p-3 text-sm normal-case tracking-normal text-white placeholder:text-[#777] focus:border-[#FF7652] focus:outline-none" />
                </label>
                <label className="block text-xs uppercase tracking-widest text-[#A3A3A3] sm:col-span-2">
                  Years of experience
                  <select value={jobExperience} onChange={(event) => setJobExperience(event.target.value)} className="mt-2 w-full border border-white/15 bg-[#111] p-3 text-sm normal-case tracking-normal text-white focus:border-[#FF7652] focus:outline-none">
                    <option value="0">No experience / looking for internships</option>
                    <option value="1">1 year</option>
                    <option value="2">2 years</option>
                    <option value="3">3 years</option>
                    <option value="4+">4+ years</option>
                  </select>
                </label>
                <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 bg-white px-5 py-3 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#FF3030] hover:text-white sm:col-span-2">
                  Search Job Portals <ArrowRight size={16} aria-hidden="true" />
                </button>
              </form>

              {jobSearchSubmitted && (
                <div className="mt-7 border-t border-white/10 pt-5">
                  <p className="mb-4 text-sm text-[#A3A3A3]">Searches for <span className="font-semibold text-white">{jobRole.trim() || selectedJobDomain}</span> · {jobExperience === '0' ? 'internships / entry level' : `${jobExperience} years experience`}</p>
                  <a href={allPortalsSearchUrl} target="_blank" rel="noopener noreferrer" className="mb-4 inline-flex min-h-11 items-center gap-2 bg-[#FF3030] px-5 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF7652]">
                    Search all portals <ArrowRight size={16} aria-hidden="true" />
                  </a>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {jobPortals.map((portal) => (
                      <a key={portal.name} href={portalSearchUrl(portal.site)} target="_blank" rel="noopener noreferrer" className="border border-white/10 p-3 text-sm text-white transition-colors hover:border-[#FF7652]">
                        Search {portal.name} <span className="text-[#FF7652]">↗</span>
                      </a>
                    ))}
                  </div>
                  <p className="mt-4 text-xs leading-5 text-[#888]">These links search live public results through Google. Experience is included as a search term; each portal may have its own filters and listings.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default HomePage;
