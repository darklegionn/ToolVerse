import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowUpRight, Award, BookOpen, BriefcaseBusiness, Check,
  CheckCircle2, ChevronDown, Circle, Database, FileCheck2, Home,
  LoaderCircle, Search, ShieldCheck, Target, Wrench, Youtube
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Job Ready'];
const RESOURCE_CATEGORIES = [
  'Free Courses',
  'Paid Courses',
  'Professional Certificates',
  'Industry Certifications',
  'YouTube Videos',
  'Documentation',
  'Practice Platforms',
  'Datasets',
  'Projects'
];

const readLearnerSession = () => {
  try {
    return JSON.parse(localStorage.getItem('toolverse-learner') || 'null');
  } catch {
    return null;
  }
};

const revealProps = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: false, amount: 0.12 },
  transition: { duration: 0.5, ease: 'easeOut' }
};

const DataAnalystPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [content, setContent] = useState(null);
  const [learner] = useState(readLearnerSession);
  const [completedLessons, setCompletedLessons] = useState(new Set());
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [certificationStatus, setCertificationStatus] = useState({});
  const [skillAssessment, setSkillAssessment] = useState({});
  const [expandedStages, setExpandedStages] = useState({ fundamentals: true });
  const [selectedLevel, setSelectedLevel] = useState(searchParams.get('level') || '');
  const [selectedCategory, setSelectedCategory] = useState('All resources');
  const [selectedProvider, setSelectedProvider] = useState('All providers');
  const [selectedCost, setSelectedCost] = useState('Any cost');
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isProgressLoading, setIsProgressLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [progressMessage, setProgressMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadContent = async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const [domainResponse, roadmapResponse, resourceResponse, certificationResponse] = await Promise.all([
          axios.get(`${API}/domains/data-analyst`),
          axios.get(`${API}/domains/data-analyst/roadmap`),
          axios.get(`${API}/domains/data-analyst/resources`),
          axios.get(`${API}/domains/data-analyst/certifications`)
        ]);

        if (isCurrent) {
          setContent({
            ...domainResponse.data,
            roadmap: roadmapResponse.data,
            resources: resourceResponse.data,
            certifications: certificationResponse.data
          });
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(error.response?.data?.detail || 'Could not load Data Analyst learning content. Check that the backend is running.');
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    loadContent();
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    if (!content || !learner?.userId || !learner?.progressToken) return undefined;
    let isCurrent = true;

    const loadProgress = async () => {
      setIsProgressLoading(true);
      try {
        const response = await axios.get(`${API}/users/${learner.userId}/progress/data-analyst`, {
          headers: { Authorization: `Bearer ${learner.progressToken}` }
        });
        if (!isCurrent) return;
        setCompletedLessons(new Set(response.data.completed_lessons || []));
        setActiveLessonId(response.data.active_lesson_id || null);
        setCertificationStatus(response.data.certification_status || {});
        setSkillAssessment(response.data.skill_assessment || {});
      } catch (error) {
        if (isCurrent) {
          setProgressMessage(error.response?.data?.detail || 'Progress could not be loaded from the backend.');
        }
      } finally {
        if (isCurrent) setIsProgressLoading(false);
      }
    };

    loadProgress();
    return () => { isCurrent = false; };
  }, [content, learner]);

  const lessons = useMemo(() => content?.roadmap.flatMap((stage) =>
    stage.modules.flatMap((module) => module.lessons.map((lesson) => ({
      ...lesson,
      moduleTitle: module.title,
      stageTitle: stage.title,
      stageId: stage.id
    })))
  ) || [], [content]);

  const resourceById = useMemo(() => new Map(
    (content?.resources || []).map((resource) => [resource.id, resource])
  ), [content]);
  const resourceProviders = [...new Set((content?.resources || []).map((resource) => resource.provider))].sort();

  const completedCount = completedLessons.size;
  const completionPercent = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;
  const moduleCount = content?.roadmap.reduce((total, stage) => total + stage.modules.length, 0) || 0;
  const completedModuleCount = content?.roadmap.reduce((total, stage) => total + stage.modules.filter((module) =>
    module.lessons.every((lesson) => completedLessons.has(lesson.id))
  ).length, 0) || 0;
  const earnedCertificationCount = Object.values(certificationStatus).filter((status) => status === 'earned').length;
  const nextLesson = lessons.find((lesson) => lesson.id === activeLessonId && !completedLessons.has(lesson.id)) ||
    lessons.find((lesson) =>
      !completedLessons.has(lesson.id) && lesson.prerequisites.every((id) => completedLessons.has(id))
    );

  const matchesSearch = (item) => {
    if (!searchText.trim()) return true;
    const searchable = [item.title, item.description, item.provider, item.category, ...(item.skills || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return searchable.includes(searchText.trim().toLowerCase());
  };

  const filteredResources = (content?.resources || []).filter((resource) => {
    if (selectedCategory !== 'All resources' && selectedCategory !== 'Projects' && resource.category !== selectedCategory) return false;
    if (selectedCategory === 'Projects') return false;
    if (selectedProvider !== 'All providers' && resource.provider !== selectedProvider) return false;
    if (selectedCost === 'Free' && !/free/i.test(resource.costType)) return false;
    if (selectedCost === 'Paid' && !/paid|subscription|varies/i.test(resource.costType)) return false;
    if (selectedLevel && !resource.level.toLowerCase().includes(selectedLevel.toLowerCase())) return false;
    return matchesSearch(resource);
  });

  const filteredProjects = (content?.projects || []).filter((project) => {
    if (selectedCategory !== 'All resources' && selectedCategory !== 'Projects') return false;
    if (selectedProvider !== 'All providers' && !project.resourceIds.some((id) => resourceById.get(id)?.provider === selectedProvider)) return false;
    if (selectedLevel && project.difficulty.toLowerCase() !== selectedLevel.toLowerCase()) return false;
    return matchesSearch(project);
  });

  const filteredTools = (content?.tools || []).filter((tool) =>
    (!selectedLevel || tool.level.toLowerCase().includes(selectedLevel.toLowerCase())) &&
    (selectedProvider === 'All providers' || tool.provider === selectedProvider) && matchesSearch(tool)
  );

  const saveProgress = async (
    nextCompleted,
    nextActiveLessonId = activeLessonId,
    nextCertificationStatus = certificationStatus,
    nextSkillAssessment = skillAssessment
  ) => {
    if (!learner?.userId || !learner?.progressToken) {
      setProgressMessage('Create a learner profile through Discover Your Domain to save progress.');
      return false;
    }

    setIsSaving(true);
    setProgressMessage('Saving progress...');
    try {
      const response = await axios.put(
        `${API}/users/${learner.userId}/progress/data-analyst`,
        {
          completed_lessons: [...nextCompleted],
          active_lesson_id: nextActiveLessonId,
          certification_status: nextCertificationStatus,
          skill_assessment: nextSkillAssessment
        },
        { headers: { Authorization: `Bearer ${learner.progressToken}` } }
      );
      setCompletedLessons(new Set(response.data.completed_lessons));
      setActiveLessonId(response.data.active_lesson_id);
      setCertificationStatus(response.data.certification_status || {});
      setSkillAssessment(response.data.skill_assessment || {});
      setProgressMessage('Progress saved to your learner profile.');
      return true;
    } catch (error) {
      setProgressMessage(error.response?.data?.detail || 'Could not save progress. Check the backend connection.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const toggleLesson = async (lesson) => {
    if (isSaving) return;
    if (!lesson.prerequisites.every((id) => completedLessons.has(id))) {
      setProgressMessage('Complete this lesson’s prerequisites first.');
      return;
    }

    const nextCompleted = new Set(completedLessons);
    if (nextCompleted.has(lesson.id)) {
      const removedIds = new Set([lesson.id]);
      let foundDependent = true;
      while (foundDependent) {
        foundDependent = false;
        lessons.forEach((candidate) => {
          if (nextCompleted.has(candidate.id) && candidate.prerequisites.some((id) => removedIds.has(id))) {
            removedIds.add(candidate.id);
            foundDependent = true;
          }
        });
      }
      removedIds.forEach((id) => nextCompleted.delete(id));
      setProgressMessage(removedIds.size > 1 ? 'Dependent lessons were also marked incomplete.' : '');
    } else {
      nextCompleted.add(lesson.id);
    }
    await saveProgress(nextCompleted, lesson.id);
  };

  const updateCertificationStatus = async (certificationId, status) => {
    const nextStatus = { ...certificationStatus };
    if (!status) delete nextStatus[certificationId];
    else nextStatus[certificationId] = status;
    await saveProgress(completedLessons, activeLessonId, nextStatus);
  };

  const updateSkillAssessment = async (assessmentId, isComplete) => {
    const nextAssessment = { ...skillAssessment, [assessmentId]: isComplete };
    await saveProgress(completedLessons, activeLessonId, certificationStatus, nextAssessment);
  };

  const toggleStage = (stageId) => {
    setExpandedStages((previous) => ({ ...previous, [stageId]: !previous[stageId] }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-white">
        <LoaderCircle className="mr-3 animate-spin text-[#FF3300]" />
        <span className="font-mono text-sm">Loading Data Analyst pathway...</span>
      </div>
    );
  }

  if (loadError || !content) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center text-white">
        <p className="mb-5 max-w-xl text-sm text-[#A3A3A3]">{loadError || 'Learning content is unavailable.'}</p>
        <button onClick={() => window.location.reload()} className="border border-white/20 px-5 py-3 text-sm hover:border-[#FF3300]">
          Retry
        </button>
      </div>
    );
  }

  const visibleStages = content.roadmap.filter((stage) => !selectedLevel || stage.level === selectedLevel);

  return (
    <div data-testid="data-analyst-page" className="min-h-screen bg-transparent text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <button aria-label="Back" onClick={() => navigate(-1)} className="shrink-0 text-white transition-colors hover:text-[#FF3300]">
              <ArrowLeft size={22} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#A3A3A3]">Tool Verse / Career Path</p>
              <h1 className="truncate text-xl font-black uppercase sm:text-2xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Data Analyst
              </h1>
            </div>
          </div>
          <button aria-label="Home" onClick={() => navigate('/')} className="text-[#A3A3A3] hover:text-white">
            <Home size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-6 sm:py-12">
        <motion.section {...revealProps} className="mb-10 border-b border-white/10 pb-8">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr] lg:items-end">
            <div>
              <p className="mb-3 text-xs uppercase tracking-[0.2em] text-[#FF3300]">{content.estimatedDuration} · Beginner to job ready</p>
              <h2 className="mb-4 max-w-3xl text-3xl font-black uppercase leading-tight sm:text-5xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Turn data into <span className="text-[#FF3300]">decisions.</span>
              </h2>
              <p className="max-w-3xl text-sm leading-7 text-[#B0B0B0]">{content.description} This pathway moves from analysis fundamentals through practical tools, portfolio work, and interview preparation. Estimates are learning guidance, not a job or placement guarantee.</p>
            </div>
            <div className="border-l-2 border-[#FF3300] pl-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase"><BriefcaseBusiness size={17} className="text-[#FF3300]" /> Career opportunities</h3>
              <div className="flex flex-wrap gap-2">
                {content.careerRoles.map((role) => (
                  <span key={role} className="border border-white/15 px-2.5 py-1 text-xs text-[#C8C8C8]">{role}</span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section {...revealProps} className="mb-12 grid gap-5 md:grid-cols-[1.2fr_1fr]">
          <div className="border border-white/15 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#A3A3A3]">Learning progress</p>
                <p className="mt-1 text-3xl font-black text-white">{completionPercent}%</p>
              </div>
              <div className="text-right text-xs text-[#A3A3A3]">
                <p>{completedCount} / {lessons.length} lessons</p>
                <p>{completedModuleCount} / {moduleCount} modules</p>
              </div>
            </div>
            <div className="h-2 w-full bg-white/10" role="progressbar" aria-label="Curriculum completion" aria-valuenow={completionPercent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-[#FF3300] transition-all duration-500" style={{ width: `${completionPercent}%` }} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {[1, 5, 10].map((milestone) => (
                <span key={milestone} className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[10px] uppercase tracking-wide ${completedModuleCount >= milestone ? 'border-[#FF3300]/60 text-[#FF7652]' : 'border-white/10 text-[#737373]'}`}>
                  <Award size={13} /> {milestone} module{milestone > 1 ? 's' : ''}
                </span>
              ))}
              <span className="border border-white/10 px-2.5 py-1.5 text-[10px] text-[#737373]">ToolVerse milestones, not provider credentials</span>
            </div>
          </div>
          <div className="flex flex-col justify-between border border-white/15 p-5 sm:p-6">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs uppercase tracking-widest text-[#A3A3A3]"><Target size={15} className="text-[#FF3300]" /> Recommended next step</p>
              {nextLesson ? (
                <>
                  <h3 className="text-lg font-bold">{nextLesson.title}</h3>
                  <p className="mt-1 text-xs text-[#A3A3A3]">{nextLesson.stageTitle} · {nextLesson.duration}</p>
                </>
              ) : (
                <h3 className="text-lg font-bold">All lessons complete. Review your portfolio and certification plan.</h3>
              )}
            </div>
            <p className="mt-4 min-h-5 text-xs text-[#A3A3A3]" role="status" aria-live="polite">
              {isProgressLoading ? 'Loading saved progress...' : isSaving ? 'Saving progress...' : progressMessage || (learner ? 'Progress syncs to your learner profile.' : 'Use Discover Your Domain to create a profile and sync progress.')}
            </p>
          </div>
        </motion.section>

        <motion.section {...revealProps} className="mb-4">
          <details className="group border border-white/15 bg-black/40">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition-colors hover:bg-white/[0.03] sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-3">
                <Youtube size={22} className="text-[#FF3300]" aria-hidden="true" />
                <span className="text-lg font-bold uppercase tracking-tight sm:text-xl" style={{ fontFamily: "'Outfit', sans-serif" }}>YouTube Videos &amp; Playlists</span>
              </span>
              <ChevronDown size={20} className="shrink-0 text-[#A3A3A3] transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 border-t border-white/10 p-5 sm:grid-cols-2 sm:p-6">
              {(content.resources || []).filter((resource) => resource.category === 'YouTube Videos').map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="border border-white/10 p-4 transition-colors hover:border-[#FF7652]">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-bold">{resource.title}</h3>
                    <ArrowUpRight size={15} className="shrink-0 text-[#FF7652]" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">{resource.description}</p>
                  <p className="mt-3 text-[10px] uppercase tracking-widest text-[#FF7652]">{resource.provider} · {resource.level} · {resource.costType}</p>
                </a>
              ))}
            </div>
          </details>
        </motion.section>

        <motion.section {...revealProps} className="mb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}><BookOpen className="text-[#FF3300]" /> Roadmap</h2>
              <p className="mt-1 text-xs text-[#A3A3A3]">Complete prerequisites in order; reopen any stage to revisit lessons.</p>
            </div>
            <select aria-label="Filter roadmap by level" value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} className="border border-white/20 bg-[#111111] px-3 py-2 text-xs text-white">
              <option value="">All levels</option>
              {LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </div>
          <div className="space-y-3">
            {visibleStages.map((stage) => {
              const stageLessons = stage.modules.flatMap((module) => module.lessons);
              const stageCompleted = stageLessons.filter((lesson) => completedLessons.has(lesson.id)).length;
              const isExpanded = Boolean(expandedStages[stage.id]);

              return (
                <article key={stage.id} className="border border-white/15 bg-[#0A0A0A]/35">
                  <button
                    aria-expanded={isExpanded}
                    onClick={() => toggleStage(stage.id)}
                    className="flex w-full items-center justify-between gap-4 p-4 text-left sm:p-5"
                  >
                    <span className="flex min-w-0 items-center gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#FF3300]/50 font-mono text-sm text-[#FF7652]">{String(stage.number).padStart(2, '0')}</span>
                      <span className="min-w-0">
                        <span className="block text-xs uppercase tracking-widest text-[#FF7652]">{stage.level} · {stage.duration}</span>
                        <span className="mt-1 block text-base font-bold sm:text-lg">{stage.title}</span>
                        <span className="mt-1 block text-xs text-[#888]">{stageCompleted}/{stageLessons.length} lessons complete · {stage.difficulty}</span>
                      </span>
                    </span>
                    <ChevronDown size={20} className={`shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>

                  {isExpanded && (
                    <div className="border-t border-white/10 px-4 py-5 sm:px-6">
                      <p className="mb-5 max-w-4xl text-sm leading-6 text-[#B0B0B0]">{stage.overview}</p>
                      <div className="mb-6 grid gap-5 md:grid-cols-2">
                        <div>
                          <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">Objectives</h3>
                          <ul className="space-y-1.5 text-xs leading-5 text-[#C8C8C8]">
                            {stage.objectives.map((objective) => <li key={objective}>• {objective}</li>)}
                          </ul>
                        </div>
                        <div>
                          <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">Prerequisites</h3>
                          <p className="text-xs leading-5 text-[#C8C8C8]">{stage.prerequisites.length ? stage.prerequisites.map((id) => content.roadmap.find((item) => item.id === id)?.title).filter(Boolean).join(', ') : 'None; start here.'}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {stage.modules.map((module) => {
                          const moduleComplete = module.lessons.every((lesson) => completedLessons.has(lesson.id));
                          return (
                            <details key={module.id} className="border border-white/10 p-4">
                              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold">
                                {moduleComplete ? <CheckCircle2 size={16} className="text-[#FF3300]" /> : <Circle size={16} className="text-[#777]" />}
                                {module.title}
                                <ChevronDown size={15} className="ml-auto text-[#777]" />
                              </summary>
                              <div className="mt-4 space-y-3">
                                {module.lessons.map((lesson) => {
                                  const isComplete = completedLessons.has(lesson.id);
                                  const isUnlocked = lesson.prerequisites.every((id) => completedLessons.has(id));
                                  return (
                                    <details key={lesson.id} className="border-l border-white/15 pl-4">
                                      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 py-1">
                                        <div>
                                          <p className="text-sm font-semibold">{lesson.title}</p>
                                          <p className="mt-1 text-[11px] text-[#888]">{lesson.duration} · {lesson.difficulty}</p>
                                        </div>
                                        <ChevronDown size={14} className="text-[#777]" />
                                      </summary>
                                      <div className="pb-2 pt-3">
                                        <div className="flex items-center gap-2">
                                          <button
                                            disabled={!isUnlocked || isSaving || !learner}
                                            onClick={() => toggleLesson(lesson)}
                                            className={`inline-flex items-center gap-1.5 border px-3 py-2 text-[10px] uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isComplete ? 'border-[#FF3300] text-[#FF7652]' : 'border-white/20 hover:border-[#FF3300]'}`}
                                          >
                                            {isComplete ? <Check size={13} /> : <Circle size={13} />}
                                            {isComplete ? 'Completed' : 'Mark complete'}
                                          </button>
                                          <button
                                            disabled={!learner || isSaving || !isUnlocked}
                                            onClick={() => saveProgress(completedLessons, lesson.id)}
                                            className="border border-white/10 px-3 py-2 text-[10px] uppercase tracking-wider text-[#A3A3A3] hover:text-white disabled:opacity-40"
                                          >
                                            Resume here
                                          </button>
                                        </div>
                                      <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">{lesson.objective}</p>
                                      <p className="mt-2 text-[11px] text-[#C8C8C8]"><span className="text-[#FF7652]">Topics:</span> {lesson.subtopics.join(' · ')}</p>
                                      <div className="mt-3 grid gap-2 text-xs text-[#A3A3A3] sm:grid-cols-2">
                                        <p><span className="text-white/75">Practice:</span> {lesson.exercise}</p>
                                        <p><span className="text-white/75">Assignment:</span> {lesson.assignment}</p>
                                      </div>
                                      {!isUnlocked && <p className="mt-2 text-[11px] text-[#FF7652]">Complete listed prerequisite lessons to unlock this checkpoint.</p>}
                                      {lesson.resourceIds?.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                          {lesson.resourceIds.map((resourceId) => resourceById.get(resourceId)).filter(Boolean).map((resource) => (
                                            <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-[#FF7652] no-underline hover:text-white">
                                              {resource.title}<ArrowUpRight size={11} />
                                            </a>
                                          ))}
                                        </div>
                                      )}
                                      </div>
                                    </details>
                                  );
                                })}
                              </div>
                            </details>
                          );
                        })}
                      </div>

                      <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
                        <div><h3 className="mb-1 text-xs uppercase tracking-widest text-[#FF7652]">Stage project</h3><p className="text-xs leading-5 text-[#C8C8C8]">{stage.project}</p></div>
                        <div><h3 className="mb-1 text-xs uppercase tracking-widest text-[#FF7652]">Completion criteria</h3><ul className="space-y-1 text-xs leading-5 text-[#C8C8C8]">{stage.completionCriteria.map((criterion) => <li key={criterion}>• {criterion}</li>)}</ul></div>
                      </div>
                      <div className="mt-4">
                        <h3 className="mb-1 text-xs uppercase tracking-widest text-[#A3A3A3]">Stage assignment</h3>
                        <p className="text-xs text-[#A3A3A3]">{stage.assignment}</p>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <h3 className="text-xs uppercase tracking-widest text-[#A3A3A3]">Stage resources</h3>
                        {stage.resourceIds.map((resourceId) => resourceById.get(resourceId)).filter(Boolean).map((resource) => (
                          <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-[#FF7652] no-underline hover:text-white">
                            {resource.title}<ArrowUpRight size={12} />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </motion.section>

        <motion.section {...revealProps} className="mb-12">
          <div className="mb-5">
            <h2 className="flex items-center gap-2 text-2xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}><ShieldCheck className="text-[#FF3300]" /> Certification tracker</h2>
            <p className="mt-1 text-xs text-[#A3A3A3]">Course completion certificates and exam-based industry certifications are different credentials. Verify current requirements and fees with each provider.</p>
          </div>
          <p className="mb-4 text-xs text-[#A3A3A3]">{earnedCertificationCount} marked earned · status is self-reported, not provider-verified</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {content.certifications.map((certification) => (
              <article key={certification.id} className="border border-white/15 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-xl">
                    <p className="text-[10px] uppercase tracking-widest text-[#FF7652]">{certification.provider} · {certification.level}</p>
                    <h3 className="mt-1 text-sm font-bold">{certification.title}</h3>
                    <p className="mt-1 text-xs text-[#A3A3A3]">{certification.credentialType}</p>
                  </div>
                  <select
                    aria-label={`Track ${certification.title}`}
                    value={certificationStatus[certification.id] || ''}
                    onChange={(event) => updateCertificationStatus(certification.id, event.target.value)}
                    disabled={!learner || isSaving}
                    className="border border-white/20 bg-[#111111] px-2 py-2 text-xs text-white disabled:opacity-50"
                  >
                    <option value="">Not tracked</option>
                    <option value="planned">Planned</option>
                    <option value="in-progress">In progress</option>
                    <option value="earned">Earned</option>
                  </select>
                </div>
                <p className="mt-3 text-xs leading-5 text-[#A3A3A3]">Skills: {certification.skills.join(', ')}</p>
                <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">Preparation: {certification.estimatedPreparationTime}</p>
                <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">Prerequisites: {certification.prerequisites}</p>
                <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">Cost and renewal: {certification.cost} {certification.renewalPolicy}</p>
                <a href={certification.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-[#FF7652] underline underline-offset-2 hover:text-white">
                  Official provider page <ArrowUpRight size={13} />
                </a>
              </article>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-[#737373]">PL-300 is highlighted in the curriculum as the priority technical certification. Completion certificates do not automatically grant exam-based industry credentials.</p>
        </motion.section>

        <motion.section {...revealProps} className="mb-12">
          <div className="mb-5 flex items-center gap-2">
            <Database className="text-[#FF3300]" />
            <div>
              <h2 className="text-2xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>Learning library</h2>
              <p className="mt-1 text-xs text-[#A3A3A3]">Search by topic, provider, skill, tool, or level. Availability and prices change; confirm details at the source.</p>
            </div>
          </div>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_0.8fr_0.7fr_0.7fr]">
            <label className="relative sm:col-span-2 lg:col-span-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777]" />
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search topics, tools, providers..." className="w-full border border-white/20 bg-[#0A0A0A]/70 py-3 pl-9 pr-3 text-sm text-white placeholder:text-[#777] focus:border-[#FF3300] focus:outline-none" />
            </label>
            <select aria-label="Filter resource category" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="border border-white/20 bg-[#111111] px-3 py-3 text-sm text-white">
              <option>All resources</option>
              {RESOURCE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select aria-label="Filter by provider" value={selectedProvider} onChange={(event) => setSelectedProvider(event.target.value)} className="border border-white/20 bg-[#111111] px-3 py-3 text-sm text-white">
              <option>All providers</option>
              {resourceProviders.map((provider) => <option key={provider}>{provider}</option>)}
            </select>
            <select aria-label="Filter by level" value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} className="border border-white/20 bg-[#111111] px-3 py-3 text-sm text-white">
              <option value="">All levels</option>
              {LEVELS.map((level) => <option key={level}>{level}</option>)}
            </select>
            <select aria-label="Filter by cost" value={selectedCost} onChange={(event) => setSelectedCost(event.target.value)} className="border border-white/20 bg-[#111111] px-3 py-3 text-sm text-white">
              <option>Any cost</option><option>Free</option><option>Paid</option>
            </select>
          </div>

          {selectedCategory !== 'Projects' && (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredResources.map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="group border border-white/15 p-4 transition-colors hover:border-[#FF3300]">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-[#FF7652]">{resource.category} · {resource.level}</p>
                      <h3 className="mt-1 text-sm font-bold">{resource.title}</h3>
                    </div>
                    <ArrowUpRight size={16} className="shrink-0 text-[#777] group-hover:text-[#FF3300]" />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">{resource.description}</p>
                  <p className="mt-2 text-[11px] text-[#888]">{resource.provider} · {resource.costType}</p>
                  <p className="mt-1 text-[10px] leading-4 text-[#666]">{resource.verificationStatus} {resource.lastVerified ? `· Last verified ${resource.lastVerified}` : '· Current details not independently verified'}</p>
                </a>
              ))}
              {filteredResources.length === 0 && <p className="border border-white/10 p-5 text-sm text-[#888]">No resources match those filters.</p>}
            </div>
          )}

          {(selectedCategory === 'All resources' || selectedCategory === 'Projects') && (
            <div className="mt-8">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold uppercase"><FileCheck2 size={18} className="text-[#FF3300]" /> Portfolio projects</h3>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((project) => (
                  <article key={project.id} className="border border-white/15 p-4">
                    <p className="text-[10px] uppercase tracking-widest text-[#FF7652]">{project.difficulty}</p>
                    <h4 className="mt-1 text-sm font-bold">{project.title}</h4>
                    <p className="mt-2 text-xs leading-5 text-[#A3A3A3]">{project.description}</p>
                    <p className="mt-3 text-[11px] text-[#888]">Skills: {project.skills.join(', ')}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {project.resourceIds.map((id) => resourceById.get(id)).filter(Boolean).map((resource) => (
                        <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#FF7652] underline underline-offset-2">{resource.provider}</a>
                      ))}
                    </div>
                  </article>
                ))}
                {filteredProjects.length === 0 && <p className="border border-white/10 p-5 text-sm text-[#888]">No projects match those filters.</p>}
              </div>
            </div>
          )}
        </motion.section>

        <motion.section {...revealProps} className="mb-12">
          <div className="mb-5 flex items-center gap-2">
            <Wrench className="text-[#FF3300]" />
            <div><h2 className="text-2xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>Tools and software</h2><p className="mt-1 text-xs text-[#A3A3A3]">Search above also filters tools by name, provider, and skill.</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <a key={tool.id} href={tool.url} target="_blank" rel="noopener noreferrer" className="border border-white/15 p-4 hover:border-[#FF3300]">
                <h3 className="text-sm font-bold">{tool.title}</h3>
                <p className="mt-1 text-xs text-[#A3A3A3]">{tool.description}</p>
                <p className="mt-2 text-[11px] text-[#888]">{tool.provider} · {tool.costType}</p>
              </a>
            ))}
            {filteredTools.length === 0 && <p className="border border-white/10 p-5 text-sm text-[#888]">No tools match the current filters.</p>}
          </div>
        </motion.section>

        <motion.section {...revealProps} className="mb-8 grid gap-8 lg:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center gap-2"><Youtube className="text-[#FF3300]" /><h2 className="text-xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>Practice and datasets</h2></div>
            <div className="space-y-2">
              {(content.resources || []).filter((resource) => ['Datasets', 'Practice Platforms'].includes(resource.category)).map((resource) => (
                <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 border border-white/15 p-3 text-xs hover:border-[#FF3300]">
                  <span><span className="font-bold">{resource.title}</span><span className="ml-2 text-[#888]">{resource.category} · {resource.costType}</span></span><ArrowUpRight size={14} className="shrink-0 text-[#FF7652]" />
                </a>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center gap-2"><BriefcaseBusiness className="text-[#FF3300]" /><h2 className="text-xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}>Interview preparation</h2></div>
            <ul className="space-y-2 border border-white/15 p-4 text-xs leading-5 text-[#C8C8C8]">
              {content.interviewTopics.map((topic) => <li key={topic}>• {topic}</li>)}
            </ul>
            <p className="mt-3 text-[11px] text-[#777]">Use timed practice and explain assumptions, validation, and limitations; no interview outcome is guaranteed.</p>
          </div>
        </motion.section>

        <motion.section {...revealProps} className="mb-12 border border-white/15 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-black uppercase" style={{ fontFamily: "'Outfit', sans-serif" }}><CheckCircle2 className="text-[#FF3300]" /> Skill self-assessment</h2>
              <p className="mt-1 text-xs text-[#A3A3A3]">Self-check your readiness; this is not a graded or externally verified assessment.</p>
            </div>
            <span className="shrink-0 text-xs text-[#A3A3A3]">{Object.values(skillAssessment).filter(Boolean).length}/{content.skillAssessment.length}</span>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {content.skillAssessment.map((item) => (
              <label key={item.id} className="flex cursor-pointer items-start gap-3 border border-white/10 p-3 hover:border-white/25">
                <input
                  type="checkbox"
                  checked={Boolean(skillAssessment[item.id])}
                  disabled={!learner || isSaving}
                  onChange={(event) => updateSkillAssessment(item.id, event.target.checked)}
                  className="mt-1 accent-[#FF3300]"
                />
                <span>
                  <span className="block text-xs font-semibold">{item.title}</span>
                  <span className="mt-1 block text-[11px] leading-5 text-[#888]">{item.description}</span>
                </span>
              </label>
            ))}
          </div>
        </motion.section>

        <div className="border-t border-white/10 pt-5 text-[11px] text-[#737373]">
          <p className="flex items-center gap-2"><CheckCircle2 size={14} className="text-[#FF7652]" /> Progress is saved in MongoDB when your learner token is valid. Certification status is self-reported.</p>
          <p className="mt-2">Prices, access, exam details, and availability can change. Verify every provider page before purchase or certification registration.</p>
        </div>
      </main>

    </div>
  );
};

export default DataAnalystPage;
