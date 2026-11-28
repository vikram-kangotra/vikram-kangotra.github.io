/* global Set */
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { FiArrowRight, FiBookOpen, FiCheck, FiCheckCircle, FiChevronDown, FiChevronLeft, FiChevronRight, FiClock, FiCode, FiDownload, FiExternalLink, FiGrid, FiList, FiLock, FiMaximize2, FiMinimize2, FiAnchor, FiTerminal, FiX } from 'react-icons/fi';
import { SEO } from '@/components/ui';
import { chapters, chapterSummary } from '@/course';
import { guidedAssemblyBySlug } from '@/course/guidedAssembly';
import { guidedKernel } from '@/course/guidedKernel';
import { guidedUefiBySlug } from '@/course/guidedUefi';
import { makeProjectGuide } from '@/course/guidedBuild';
import { getCExerciseTests } from '@/course/cExerciseTests';
import { makeCheckpointBrief } from '@/course/checkpointBriefs';
import { assemblyReadingAids } from '@/course/assemblyReadingAids';
import { systemsReadingAids } from '@/course/systemsReadingAids';
import { getCheckpointLessonIndex, getLessonGate, isCheckpointPassed, isCheckpointSkipped } from '@/course/lessonAccess';
import { resolveLessonProgress, lessonProgressPatch, isChapterComplete } from '@/course/lessonProgress';
import CourseShell from '@/components/course/CourseShell';
import ChapterOutline from '@/components/course/ChapterOutline';
import useTopicCatalog from '@/components/course/useTopicCatalog';
import { searchTopics } from '@/course/topicCatalog';
import CodeBlock from '@/components/course/CodeBlock';
import LessonVisual from '@/components/course/LessonVisual';
import LessonDepth from '@/components/course/LessonDepth';
import DetailedGuide, { TopicExercises } from '@/components/course/DetailedGuide';
import ChapterStudyPlan from '@/components/course/ChapterStudyPlan';
import CheckpointBrief from '@/components/course/CheckpointBrief';
import { LessonIntroduction, LessonReasoning } from '@/components/course/LessonTeaching';
import useCourseProgress from '@/components/course/useCourseProgress';
import styles from '@/components/course/chapter-workspace.module.css';

const ConceptLab = dynamic(() => import('@/components/course/ConceptLab'), { loading: () => <p>Loading the visual model…</p> });
const BootMachine = dynamic(() => import('@/components/course/BootMachine'), { ssr: false, loading: () => <div className={styles.loading}><FiTerminal /><p>Preparing your project workspace…</p></div> });
const clampSplit = (value) => Math.min(60, Math.max(35, Number(value) || 45));
function Inline({ text }) { return <>{text.split(/(`[^`]+`)/g).map((part, i) => part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part)}</>; }
function Tabs({ id, label, items, active, onChange }) {
  function key(event, index) {
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const next = offset ? (index + offset + items.length) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault(); onChange(items[next].id); document.getElementById(`${id}-tab-${items[next].id}`)?.focus();
  }
  return <div className={styles.tabs} role="tablist" aria-label={label}>{items.map((item, i) => <button key={item.id} id={`${id}-tab-${item.id}`} type="button" role="tab" aria-selected={active === item.id} aria-controls={`${id}-panel-${item.id}`} tabIndex={active === item.id ? 0 : -1} onClick={() => onChange(item.id)} onKeyDown={(event) => key(event, i)}>{item.icon}{item.label}</button>)}</div>;
}
export default function Chapter(props) {
  return <CourseShell immersive context="BUILDING AN OS FROM SCRATCH"><ChapterWorkspace key={props.chapter.slug} {...props} /></CourseShell>;
}
Chapter.coursePage = true;

function ChapterWorkspace({ chapter, roadmap, previous, next }) {
  const router = useRouter();
  const { progress, update: updateProgress, loaded, storageAvailable } = useCourseProgress();
  const savedState = progress[chapter.slug] || {};
  const state = resolveLessonProgress(chapter, savedState);
  const update = (patch) => updateProgress(chapter.slug, { ...patch, ...(patch.lessons ? lessonProgressPatch(chapter, patch.lessons) : {}) });
  const progressStateRef = useRef(state);
  progressStateRef.current = state;
  const updateRef = useRef(update);
  updateRef.current = update;
  const machinePractice = chapter.lab === 'boot';
  const chapterNumber = String(roadmap.findIndex((item) => item.slug === chapter.slug) + 1).padStart(2, '0');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [readerTab, setReaderTab] = useState('lesson');
  const [furtherPractice, setFurtherPractice] = useState(false);
  const [practiceTab, setPracticeTab] = useState('machine');
  const [mobilePane, setMobilePane] = useState('reading');
  const [focusMode, setFocusMode] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceMounted, setWorkspaceMounted] = useState(false);
  const [workspacePinned, setWorkspacePinned] = useState(false);
  const workspaceTrigger = useRef(null);
  const mobileReadSwitch = useRef(null);
  const mobilePracticeSwitch = useRef(null);
  const [split, setSplit] = useState(45);
  const [dragging, setDragging] = useState(false);
  const [chapterQuery, setChapterQuery] = useState('');
  const [catalogEnabled, setCatalogEnabled] = useState(false);
  const { catalog, loading: catalogLoading, error: catalogError } = useTopicCatalog(catalogEnabled);
  const [restored, setRestored] = useState(false);
  const [navigationNotice, setNavigationNotice] = useState(null);
  const [checkpointBusy, setCheckpointBusy] = useState(false);
  const checkpointBusyRef = useRef(false);
  const onCheckpointBusyChange = useCallback((busy) => {
    checkpointBusyRef.current = busy;
    setCheckpointBusy(busy);
  }, []);
  const dialog = useRef(null);
  const curriculumTrigger = useRef(null);
  const columns = useRef(null);
  const readerScroll = useRef(null);
  const practiceBody = useRef(null);
  const practiceScroll = useRef(null);
  const practicePositions = useRef({});
  const lessonHeading = useRef(null);
  const problemHeading = useRef(null);
  const readerPositions = useRef({});
  const section = chapter.sections[lessonIndex];
  const workspaceKey = `vk-os-workspace-v2:${chapter.slug}`;
  const readLessons = state.lessons || [];
  const guide = chapter.guide;
  const gate = getLessonGate(chapter, state);
  const gateLessonIndex = gate?.lessonIndex;
  const gateRef = useRef(gate);
  gateRef.current = gate;
  const blockedLesson = loaded && gate && lessonIndex > gate.lessonIndex;
  const lessonLocked = (index) => !!gate && index > gate.lessonIndex;
  const lockReason = (index) => lessonLocked(index) ? `Pass or skip the checkpoint in lesson ${gate.lessonIndex + 1} to unlock this lesson.` : '';
  const upcomingStep = guide.steps.findIndex(step => getCheckpointLessonIndex(chapter, step) >= lessonIndex);
  const buildIndex = upcomingStep < 0 ? guide.steps.length - 1 : upcomingStep;
  const buildStep = guide.steps[buildIndex];
  const nextProblemLesson = guide.steps[buildIndex + 1] ? chapter.sections.findIndex(item => item.id === guide.steps[buildIndex + 1].sectionId) : -1;
  const checkpointReadingEnd = getCheckpointLessonIndex(chapter, buildStep);
  const atCheckpoint = readerTab === 'problem' ? buildStep.sectionId === section.id : checkpointReadingEnd === lessonIndex;
  const readingCheckpointGroup = section.id === buildStep.sectionId || section.parentSectionId === buildStep.sectionId;
  const checkpointReady = atCheckpoint && (readerTab === 'problem' || (state.openBuilds || []).includes(buildIndex));
  const checkpointPassed = isCheckpointPassed(buildStep, buildIndex, state);
  const checkpointSkipped = !checkpointPassed && isCheckpointSkipped(buildIndex, state);
  const skippedBuilds = guide.steps.filter((step, index) => isCheckpointSkipped(index, state) && !isCheckpointPassed(step, index, state)).length;
  const allBuildsPassed = guide.steps.every((step, index) => isCheckpointPassed(step, index, state));
  const chapterAttempted = (state.buildAttempts || []).includes(guide.steps.length - 1);
  const longCode = section.code && /^(asm|c|cpp)$/i.test(section.code.language) && (section.code.source.split('\n').length > 12 || section.code.source.includes('; --- Your lesson program starts here ---'));
  const diagramAfter = Math.min(section.paragraphs.length, Math.max(1, section.teaching?.diagramAfter || 2));
  const sectionAttempted = atCheckpoint && (state.buildAttempts || []).includes(buildIndex);

  const labComplete = machinePractice ? allBuildsPassed : !!state.lab;
  const ready = !!state.read && labComplete && allBuildsPassed;
  const completed = !!state.complete && ready;
  const passedBuilds = guide.steps.filter((step, index) => isCheckpointPassed(step, index, state)).length;
  const firstUnpassed = guide.steps.findIndex((step, index) => !isCheckpointPassed(step, index, state));
  const firstUnread = chapter.sections.findIndex((_, index) => !readLessons.includes(index));
  const remaining = [
    ...(!state.read ? [`Read ${Math.max(1, chapter.sections.length - readLessons.length)} remaining lesson${chapter.sections.length - readLessons.length === 1 ? '' : 's'}.`] : []),
    ...(!allBuildsPassed ? [`Pass ${guide.steps.length - passedBuilds} remaining coding checkpoint${guide.steps.length - passedBuilds === 1 ? '' : 's'}: ${guide.steps[firstUnpassed].title}.`] : []),
    ...(!machinePractice && !state.lab ? ['Solve the chapter’s visual model.'] : []),
  ];
  const steps = [
    { label: 'Read the lessons', detail: `${state.read ? chapter.sections.length : readLessons.length} of ${chapter.sections.length} read`, done: state.read, action: () => goLesson(firstUnread < 0 ? lessonIndex : firstUnread) },
    { label: 'Pass the coding checkpoints', detail: `${passedBuilds} of ${guide.steps.length} passed`, done: allBuildsPassed, action: () => openCheckpoint(firstUnpassed < 0 ? guide.steps.length - 1 : firstUnpassed) },
    ...(!machinePractice ? [{ label: 'Solve the visual model', detail: state.lab ? 'Prediction checked' : 'Explore the model and test your prediction', done: state.lab, action: () => openPractice('explore', 'experiment') }] : []),
  ];
  const readerTabs = [{ id: 'lesson', label: 'Lesson', icon: <FiBookOpen /> }, { id: 'problem', label: 'Problem', icon: <FiCode /> }, { id: 'overview', label: 'Outline', icon: <FiList /> }, { id: 'review', label: 'Progress', icon: <FiCheckCircle /> }];
  const practiceTabs = [{ id: 'machine', label: 'Workspace', icon: <FiTerminal /> }, ...(!machinePractice ? [{ id: 'explore', label: 'Visualize', icon: <FiGrid /> }] : [])];
  const labContext = { '12': 'Connect the block layer to its first client: repair the FAT chain, then explain which cluster reads become sector requests.', '15': 'Trace what happens before a shell executes a program: repair its ELF load description and account for the memory the loader creates.', '16': 'This model revisits legacy 32-bit, two-level paging. Compare it with the four-level x86-64 walk in the lesson; test long mode using QEMU.', '17': 'This model uses one CPU. Compare its accounting with multiple run queues; it does not simulate APIC delivery or SMP.' }[chapter.id];

  const practiceScroller = useCallback(() => {
    return practiceScroll.current && window.getComputedStyle(practiceScroll.current).overflowY !== 'visible' ? practiceScroll.current : practiceBody.current;
  }, []);
  const focusPracticeTarget = useCallback((id) => {
    const target = document.getElementById(id);
    const scroller = practiceScroller();
    if (!target || !scroller) return;
    scroller.scrollTop = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    target.focus({ preventScroll: true });
  }, [practiceScroller]);

  useEffect(() => {
    if (loaded && !Array.isArray(savedState.lessonIds)) updateRef.current({ ...lessonProgressPatch(chapter, state.lessons), complete: state.complete });
  }, [loaded, savedState.lessonIds, chapter, state.lessons, state.complete]);
  useEffect(() => {
    if (!loaded) return;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(workspaceKey) || '{}') || {}; setSplit(clampSplit(localStorage.getItem('vk-os-pane-split'))); localStorage.setItem('vk-os-last-chapter', chapter.slug); } catch { /* Keep a usable default workspace. */ }
    const savedIndex = chapter.sections.findIndex((item) => item.id === saved.lesson);
    let restoredIndex = Math.max(0, savedIndex);
    if (savedIndex >= 0) {
      const prerequisite = gateRef.current;
      const blocked = prerequisite && savedIndex > prerequisite.lessonIndex;
      restoredIndex = blocked ? prerequisite.lessonIndex : savedIndex;
      if (blocked) setNavigationNotice({ requested: savedIndex, ...prerequisite });
    }
    // A saved Problem view always belongs to the original checkpoint anchor.
    // Newly inserted supporting lessons can now be the group's reading gate.
    if (saved.readerTab === 'problem') {
      const step = guide.steps.find(item => getCheckpointLessonIndex(chapter, item) >= restoredIndex) || guide.steps.at(-1);
      restoredIndex = Math.max(0, chapter.sections.findIndex(item => item.id === step?.sectionId));
    }
    setLessonIndex(restoredIndex);
    if (['lesson', 'problem', 'overview', 'review'].includes(saved.readerTab)) setReaderTab(saved.readerTab);
    if (['machine', ...(!machinePractice ? ['explore'] : [])].includes(saved.practiceTab)) setPracticeTab(saved.practiceTab);
    if (saved.practiceTab === 'code') setReaderTab('review');
    if (saved.workspaceOpen && saved.practiceTab !== 'code') { setWorkspaceOpen(true); setWorkspaceMounted(true); }
    setWorkspacePinned(!!saved.workspacePinned);
    function followHash() {
      setFurtherPractice(false);
      const hash = window.location.hash.slice(1);
      const problem = guide.steps.find(step => `problem-${step.sectionId}` === hash);
      const index = chapter.sections.findIndex((item) => problem ? item.id === problem.sectionId : `lesson-${item.id}` === hash);
      if (index >= 0) {
        const prerequisite = gateRef.current;
        const blocked = prerequisite && index > prerequisite.lessonIndex;
        const destination = blocked ? (problem ? chapter.sections.findIndex(item => item.id === guide.steps[prerequisite.stepIndex].sectionId) : prerequisite.lessonIndex) : index;
        setLessonIndex(destination); setReaderTab(problem ? 'problem' : 'lesson'); setMobilePane('reading'); setFocusMode(false);
        if (problem) {
          const openedIndex = guide.steps.findIndex(step => step.sectionId === chapter.sections[destination].id);
          const openBuilds = progressStateRef.current.openBuilds || [];
          if (!openBuilds.includes(openedIndex)) updateRef.current({ openBuilds: [...openBuilds, openedIndex] });
          setPracticeTab('machine'); setWorkspaceMounted(true); setWorkspaceOpen(true);
        }
        setNavigationNotice(blocked ? { requested: index, ...prerequisite } : null);
        if (blocked) replaceHash(`${problem ? 'problem' : 'lesson'}-${chapter.sections[destination].id}`);
        requestAnimationFrame(() => readerScroll.current?.scrollTo({ top: 0 }));
      }
      else if (['machine-lab', 'experiment'].includes(hash)) {
        setPracticeTab(hash === 'experiment' && !machinePractice ? 'explore' : 'machine'); setWorkspaceMounted(true); setWorkspaceOpen(true); setMobilePane('practice');
      } else if (['workshop', 'explain'].includes(hash)) { setReaderTab('review'); setMobilePane('reading'); }
      else if (hash === 'chapter-guide' || hash === 'checkpoint') { setReaderTab(hash === 'chapter-guide' ? 'overview' : 'review'); setMobilePane('reading'); }
      else if (hash === 'read' || hash === 'chapter-reading') { setReaderTab('lesson'); setMobilePane('reading'); }
    }
    followHash(); setRestored(true);
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, [loaded, chapter, focusPracticeTarget, machinePractice, workspaceKey, guide.steps]);
  useEffect(() => {
    if (!loaded || !restored || blockedLesson) return;
    try { localStorage.setItem(workspaceKey, JSON.stringify({ lesson: section.id, readerTab, practiceTab, workspaceOpen, workspacePinned })); } catch { /* Draft and navigation persistence is optional. */ }
  }, [section.id, readerTab, practiceTab, workspaceOpen, workspacePinned, loaded, restored, blockedLesson, workspaceKey]);
  // A pass can be revoked by editing an earlier checkpoint or by progress syncing
  // from another tab. Never leave a now-locked lesson or workspace active.
  useEffect(() => {
    if (!loaded || !restored || !blockedLesson) return;
    const prerequisite = gateRef.current;
    setNavigationNotice({ requested: lessonIndex, ...prerequisite });
    setLessonIndex(prerequisite.lessonIndex); setReaderTab('lesson'); setMobilePane('reading');
    setWorkspaceOpen(false); setWorkspacePinned(false); setFocusMode(false);
    replaceHash(`lesson-${chapter.sections[prerequisite.lessonIndex].id}`);
    requestAnimationFrame(() => { readerScroll.current?.scrollTo({ top: 0 }); lessonHeading.current?.focus({ preventScroll: true }); });
  }, [loaded, restored, blockedLesson, lessonIndex, chapter.sections]);
  useEffect(() => {
    if (navigationNotice && (gateLessonIndex === undefined || gateLessonIndex >= navigationNotice.requested)) setNavigationNotice(null);
  }, [gateLessonIndex, navigationNotice]);
  function replaceHash(hash) { window.history.replaceState(window.history.state, '', `#${hash}`); }
  function selectReaderTab(tab) {
    setFurtherPractice(false);
    readerPositions.current[`${section.id}:${readerTab}`] = readerScroll.current?.scrollTop || 0;
    if (tab === 'problem') { openCheckpoint(buildIndex, false); return; }
    setReaderTab(tab); setMobilePane('reading'); setFocusMode(false);
    if (!workspacePinned) setWorkspaceOpen(false);
    replaceHash(tab === 'lesson' ? `lesson-${section.id}` : tab === 'overview' ? 'chapter-guide' : 'checkpoint');
    requestAnimationFrame(() => { if (readerScroll.current) readerScroll.current.scrollTop = readerPositions.current[`${section.id}:${tab}`] || 0; });
  }
  function goLesson(index, moveFocus = true) {
    setFurtherPractice(false);
    if (!loaded) return false;
    const prerequisite = gateRef.current;
    if (prerequisite && index > prerequisite.lessonIndex) {
      setNavigationNotice({ requested: index, ...prerequisite });
      return false;
    }
    setNavigationNotice(null);
    setLessonIndex(index); setReaderTab('lesson'); setMobilePane('reading'); setFocusMode(false);
    if (!workspacePinned) setWorkspaceOpen(false);
    replaceHash(`lesson-${chapter.sections[index].id}`);
    requestAnimationFrame(() => { readerScroll.current?.scrollTo({ top: 0 }); if (moveFocus) lessonHeading.current?.focus({ preventScroll: true }); });
    return true;
  }
  function advanceLesson() {
    if (!loaded || blockedLesson) return;
    if (atCheckpoint && !checkpointPassed && !checkpointSkipped) { openCheckpoint(buildIndex); return; }
    const lessons = [...new Set([...readLessons, lessonIndex])];
    update({ lessons, read: lessons.length === chapter.sections.length || !!state.read });
    if (lessonIndex + 1 < chapter.sections.length) goLesson(lessonIndex + 1);
    else { selectReaderTab('review'); requestAnimationFrame(() => document.getElementById('checkpoint-heading')?.focus()); }
  }
  function completeLesson() {
    if (!loaded || blockedLesson) return;
    if (atCheckpoint && !checkpointPassed && !checkpointSkipped) {
      // Only the Lesson footer acknowledges reading. Direct Problem navigation
      // and successful submissions keep reading and coding progress separate.
      if (readerTab === 'lesson') {
        const lessons = [...new Set([...readLessons, lessonIndex])];
        update({ lessons, read: lessons.length === chapter.sections.length || !!state.read });
      }
      openCheckpoint(buildIndex); return;
    }
    if (readerTab !== 'lesson') {
      if (checkpointReadingEnd + 1 < chapter.sections.length) goLesson(checkpointReadingEnd + 1);
      else selectReaderTab('review');
      return;
    }
    advanceLesson();
  }
  function skipCheckpoint() {
    if (!loaded || blockedLesson || !atCheckpoint || checkpointPassed || checkpointBusyRef.current) return;
    const lessons = readerTab === 'lesson' ? [...new Set([...readLessons, lessonIndex])] : readLessons;
    const patch = { skippedCheckpoints: [...new Set([...(state.skippedCheckpoints || []), buildIndex])], lessons, read: lessons.length === chapter.sections.length || !!state.read, complete: false };
    update(patch);
    // Allow this deliberate navigation immediately, before React publishes progress.
    gateRef.current = getLessonGate(chapter, { ...state, ...patch });
    const nextLesson = readerTab === 'problem' ? checkpointReadingEnd + 1 : lessonIndex + 1;
    if (nextLesson < chapter.sections.length) goLesson(nextLesson);
    else { setNavigationNotice(null); selectReaderTab('review'); requestAnimationFrame(() => document.getElementById('checkpoint-heading')?.focus()); }
  }
  function recordAttempt() { update({ buildAttempts: [...new Set([...(state.buildAttempts || []), buildIndex])] }); }
  function recordBuild() { update({ skippedCheckpoints: (state.skippedCheckpoints || []).filter(index => index !== buildIndex), buildSteps: [...new Set([...(state.buildSteps || []), buildIndex])], ...(buildStep.tests ? { behaviorChecks: [...new Set([...(state.behaviorChecks || []), buildIndex])] } : {}), ...(buildIndex === guide.steps.length - 1 && machinePractice ? { assembly: true } : {}) }); }
  function invalidateBuild() { update({ buildSteps: (state.buildSteps || []).filter(index => index < buildIndex), behaviorChecks: (state.behaviorChecks || []).filter(index => index < buildIndex), buildRuns: (state.buildRuns || []).filter(index => index < buildIndex), assembly: false, complete: false }); }
  function openPractice(tab, target) {
    if (!loaded || blockedLesson) return;
    practicePositions.current[practiceTab] = practiceScroller()?.scrollTop || 0;
    setPracticeTab(tab); setWorkspaceMounted(true); setWorkspaceOpen(true); setMobilePane('practice');
    if (target) replaceHash(target);
    requestAnimationFrame(() => { if (target) focusPracticeTarget(target); else { const scroller = practiceScroller(); if (scroller) scroller.scrollTop = practicePositions.current[tab] || 0; } });
  }
  function closeWorkspace() {
    setWorkspaceOpen(false); setWorkspacePinned(false); setFocusMode(false); setMobilePane('reading');
    replaceHash(readerTab === 'lesson' || readerTab === 'problem' ? `${readerTab}-${section.id}` : readerTab === 'overview' ? 'chapter-guide' : 'checkpoint');
    requestAnimationFrame(() => workspaceTrigger.current?.focus());
  }
  function writeSolution() {
    openPractice('machine');
    requestAnimationFrame(() => focusPracticeTarget('machine-lab'));
  }
  function openCheckpoint(index, moveFocus = true) {
    setFurtherPractice(false);
    if (!loaded) return;
    const requested = chapter.sections.findIndex(item => item.id === guide.steps[index].sectionId);
    const prerequisite = gateRef.current;
    const blocked = prerequisite && requested > prerequisite.lessonIndex;
    if (blocked) index = prerequisite.stepIndex;
    const sectionIndex = chapter.sections.findIndex(item => item.id === guide.steps[index].sectionId);
    if (!goLesson(sectionIndex, false)) return;
    if (blocked) setNavigationNotice({ requested, ...prerequisite });
    update({ openBuilds: [...new Set([...(state.openBuilds || []), index])] });
    setReaderTab('problem');
    openPractice('machine');
    setMobilePane('reading');
    replaceHash(`problem-${chapter.sections[sectionIndex].id}`);
    requestAnimationFrame(() => { readerScroll.current?.scrollTo({ top: 0 }); if (moveFocus) problemHeading.current?.focus({ preventScroll: true }); });
  }
  function resize(value) { const nextSplit = clampSplit(value); setSplit(nextSplit); try { localStorage.setItem('vk-os-pane-split', String(nextSplit)); } catch { /* Keep the current layout. */ } }
  function drag(event) { if (!dragging || !columns.current) return; const rect = columns.current.getBoundingClientRect(); resize((event.clientX - rect.left) / rect.width * 100); }
  function resizeKey(event) { const value = event.key === 'ArrowLeft' ? split - 2 : event.key === 'ArrowRight' ? split + 2 : event.key === 'Home' ? 35 : event.key === 'End' ? 60 : null; if (value !== null) { event.preventDefault(); resize(value); } }
  function showCurriculum() { setChapterQuery(''); setCatalogEnabled(true); dialog.current?.showModal(); dialog.current?.querySelector('input')?.focus(); }
  function closeCurriculum() { dialog.current?.close(); setCatalogEnabled(false); curriculumTrigger.current?.focus(); }
  function chooseChapter(slug) { closeCurriculum(); if (slug !== chapter.slug) router.push(`/learn/os/${slug}`); }
  function chooseTopic(event, item) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    closeCurriculum();
    if (item.kind === 'lesson' && item.chapterSlug === chapter.slug) {
      event.preventDefault();
      const index = chapter.sections.findIndex(section => item.lessonHref.endsWith(`#lesson-${section.id}`));
      if (index >= 0) goLesson(index);
    }
  }
  const matchingTopics = chapterQuery.trim() ? searchTopics(catalog, chapterQuery) : [];
  const searching = !!chapterQuery.trim();

  const previousLessonLabel = readerTab === 'lesson' ? 'Previous lesson' : 'Back to lesson';
  const mobileReadingLabel = readerTabs.find((tab) => tab.id === readerTab)?.label || 'Lesson';
  const needsCheckpoint = atCheckpoint && !checkpointPassed && !checkpointSkipped;
  const nextLessonLabel = furtherPractice && readerTab === 'problem'
    ? 'Back to lesson'
    : readerTab === 'problem'
      ? checkpointPassed || checkpointSkipped ? 'Continue reading' : 'Write solution'
      : readerTab === 'lesson'
        ? needsCheckpoint
          ? checkpointReady ? 'Return to coding checkpoint' : 'Open coding checkpoint'
          : lessonIndex + 1 === chapter.sections.length ? 'Finish chapter reading' : 'Read & continue'
        : 'Continue reading';
  const shortNextLabel = readerTab === 'lesson' && needsCheckpoint
    ? 'Checkpoint'
    : nextLessonLabel === 'Finish chapter reading' ? 'Finish reading' : nextLessonLabel;

  function switchMobilePane(pane) {
    setMobilePane(pane);
    const target = pane === 'reading' ? mobilePracticeSwitch : mobileReadSwitch;
    requestAnimationFrame(() => target.current?.focus({ preventScroll: true }));
  }

  return <>
    <SEO title={`${chapter.title}: Building an OS from Scratch`} description={chapter.subtitle} path={`/learn/os/${chapter.slug}`} />
    <nav className={styles.chapterBar} aria-label="Chapter navigation">
      <button ref={curriculumTrigger} className={styles.curriculumButton} onClick={showCurriculum} aria-label="Curriculum" aria-haspopup="dialog"><FiList /><span>Curriculum</span><FiChevronDown /></button>
      <div className={styles.chapterIdentity}><span className={styles.chapterIndex}>{chapterNumber} / {roadmap.length}</span><h1>{chapter.title}</h1></div>
      <div className={styles.chapterArrows}>{previous ? <Link prefetch={false} href={`/learn/os/${previous.slug}`} aria-label={`Previous chapter: ${previous.title}`} title={previous.title}><FiChevronLeft /></Link> : <span aria-hidden="true"><FiChevronLeft /></span>}{next ? <Link prefetch={false} href={`/learn/os/${next.slug}`} aria-label={`Next chapter: ${next.title}`} title={next.title}><FiChevronRight /></Link> : <span aria-hidden="true"><FiChevronRight /></span>}</div>
      <span className={styles.chapterState}>{completed ? <><FiCheckCircle /> Completed</> : <><span className={styles.statusDot} /> In progress</>}</span>
    </nav>
    <div ref={columns} className={styles.columns} data-mobile-pane={mobilePane} data-workspace={workspaceOpen} data-focus={focusMode} data-dragging={dragging} style={{ '--reading-width': `${split}fr`, '--practice-width': `${100 - split}fr` }}>
      <aside className={styles.chapterRail} hidden={workspaceOpen}>
        <ChapterOutline chapter={chapter} lessonIndex={lessonIndex} readLessons={readLessons} guide={guide} state={state} gate={gate} onSelectLesson={goLesson} />
      </aside>
      <section id="chapter-reading" className={styles.reading} aria-label="Chapter reading">
        <div className={styles.paneTop}>
          <Tabs id="reader" label="Reading views" items={readerTabs} active={readerTab} onChange={selectReaderTab} />
          <button ref={workspaceTrigger} className={styles.workspaceToggle} aria-label={workspaceOpen ? 'Hide workspace' : 'Open workspace'} aria-expanded={workspaceOpen} aria-controls="chapter-practice" onClick={() => workspaceOpen ? closeWorkspace() : openPractice('machine', 'machine-lab')} title={workspaceOpen ? 'Hide workspace' : 'Open workspace'}><FiTerminal aria-hidden="true" /><span>{workspaceOpen ? 'Hide workspace' : 'Open workspace'}</span></button>
          {workspaceOpen && <button ref={mobilePracticeSwitch} className={styles.paneSwitch} type="button" aria-controls="chapter-practice" onClick={() => switchMobilePane('practice')}><FiTerminal aria-hidden="true" /><span>{practiceTab === 'explore' ? 'Model' : 'Code'}</span></button>}
        </div>
        {navigationNotice && <div className={styles.accessNotice} role="status" aria-label="Lesson access"><FiLock aria-hidden="true" /><div><strong>Lesson {navigationNotice.requested + 1} is locked.</strong><p>Pass or skip the checkpoint in lesson {navigationNotice.lessonIndex + 1} to continue: {guide.steps[navigationNotice.stepIndex].title}.</p><button type="button" onClick={() => openCheckpoint(navigationNotice.stepIndex)}>Open required checkpoint <FiArrowRight aria-hidden="true" /></button></div></div>}
        <div ref={readerScroll} className={styles.readerScroll}>
          <div id="reader-panel-lesson" role="tabpanel" aria-labelledby="reader-tab-lesson" hidden={readerTab !== 'lesson' || blockedLesson} tabIndex={0}>
            <article id={`lesson-${section.id}`} className={styles.lesson}>
              <div className={styles.lessonMeta}><span>{chapter.phase}</span><span>Lesson {lessonIndex + 1} of {chapter.sections.length}</span><span>About {section.studyMinutes} min to read & trace</span>{readLessons.includes(lessonIndex) && <span className={styles.readBadge}><FiCheck /> Read</span>}</div>
              <h2 ref={lessonHeading} tabIndex={-1}>{section.title.replace(/^\s*\d+(?:\.\d+)*\s*[.)\-–\u2014:]\s*/, '')}</h2>
              <LessonIntroduction teaching={section.teaching} />
              {!atCheckpoint && readingCheckpointGroup && (state.openBuilds || []).includes(buildIndex) && <div className={styles.problemActions}><button type="button" onClick={() => openCheckpoint(buildIndex)}>Return to coding checkpoint</button></div>}
              <div className={styles.prose}>{section.paragraphs.slice(0, diagramAfter).map((text, i) => <p key={i}><Inline text={text} /></p>)}</div>
              {section.aid && <LessonVisual aid={section.aid} />}
              <div className={styles.prose}>{section.paragraphs.slice(diagramAfter).map((text, i) => <p key={i}><Inline text={text} /></p>)}</div>
              {section.code && (!longCode || guide.learnerHelpers) && <CodeBlock code={section.code} />}
              {section.code && longCode && !guide.learnerHelpers && <aside className={styles.callout}><FiCode /><div><strong>Build this part step by step.</strong><p>{guide.kind === 'assembly' ? <>Practice this idea in <code>{guide.file || 'lesson.asm'}</code>; put any data declarations in <code>data.inc</code>. {guide.learnerHelpers ? <>Write reusable output functions in <code>console.asm</code> and call them from <code>lesson.asm</code>. </> : null}The coding checkpoint specifies which part to write and which inputs the lab supplies.</> : <>Use the explanation to implement <code>{section.code.filename}</code> in your growing project.</>} Open the checkpoint’s hints or peek at an answer whenever you need help.</p>{guide.kind === 'project' && <details><summary>Peek at this section’s reference</summary><CodeBlock code={section.code.source.includes('; --- Your lesson program starts here ---') ? { ...section.code, source: section.code.source.split('lesson:\n')[1].split('; --- End of lesson program ---')[0] } : section.code} /></details>}</div></aside>}
              {section.callout && <aside className={styles.callout}><FiBookOpen /><div><strong>{section.callout.title}</strong><p><Inline text={section.callout.text} /></p></div></aside>}
              <LessonDepth key={`depth:${section.id}`} depth={section.deepDive} />
              <DetailedGuide key={`topics:${section.id}`} topics={section.topics} lessonTopic={!!section.parentSectionId} onPractice={() => { setFurtherPractice(true); setReaderTab('problem'); setMobilePane('reading'); if (!workspacePinned) setWorkspaceOpen(false); requestAnimationFrame(() => { readerScroll.current?.scrollTo({ top: 0 }); problemHeading.current?.focus({ preventScroll: true }); }); }} />
              <LessonReasoning key={`${chapter.slug}:${section.id}`} teaching={section.teaching} chapterSlug={chapter.slug} sectionId={section.id} />
              {atCheckpoint && <div className={styles.tryCard}><span className={styles.tryIcon}><FiTerminal /></span><div><strong>{checkpointPassed ? 'Checkpoint passed.' : checkpointSkipped ? 'Checkpoint skipped.' : checkpointReady ? 'Your coding checkpoint is ready.' : 'Put this lesson into practice.'}</strong><p>{checkpointPassed ? 'Continue when you are ready, or reopen the problem and your code to experiment.' : checkpointSkipped ? 'You can continue reading. Reopen this task whenever you want to submit it; skipping does not count as a pass.' : 'Open the Problem tab for the requirements, given inputs, and expected result. Your workspace opens beside it so you can write and submit your solution.'}</p></div><button onClick={() => openCheckpoint(buildIndex)} aria-label="Open this section’s coding checkpoint"><FiArrowRight /></button></div>}
              {atCheckpoint && !checkpointPassed && !checkpointSkipped && !workspaceOpen && <div className={styles.skipCheckpoint}><button type="button" disabled={checkpointBusy} onClick={skipCheckpoint}>Skip checkpoint</button><span>{checkpointBusy ? 'Wait for the current run or submission to finish, or stop it in the workspace.' : 'Continue reading and return to this task later. It will be marked Skipped.'}</span></div>}

            </article>
          </div>
          <div id="reader-panel-problem" role="tabpanel" aria-labelledby="reader-tab-problem" hidden={readerTab !== 'problem' || blockedLesson} tabIndex={0} className={styles.problem}>
            {furtherPractice ? <><h2 ref={problemHeading} tabIndex={-1}>Further practice: {section.title}</h2><div className={styles.problemActions}><button type="button" onClick={() => selectReaderTab('lesson')}>Back to supporting lesson</button><button type="button" onClick={() => { setFurtherPractice(false); openCheckpoint(buildIndex); }}>Open coding checkpoint</button></div><TopicExercises key={section.id} topics={section.topics} /></> : <>
            <CheckpointBrief
              brief={buildStep.brief}
              headingRef={problemHeading}
              total={guide.steps.length}
              status={checkpointPassed ? 'Passed' : checkpointSkipped ? 'Skipped' : undefined}
              interfaceCode={buildStep.interface ? { language: 'c', filename: guide.file, source: buildStep.interface } : undefined}
            >
              <div className={styles.problemActions}>
                <button type="button" className={styles.writeSolution} onClick={writeSolution}><FiTerminal aria-hidden="true" /> Write solution</button>
                <button type="button" onClick={() => selectReaderTab('lesson')}><FiBookOpen aria-hidden="true" /> Read lesson</button>
              </div>
              <nav className={styles.problemNavigation} aria-label="Coding problems"><button type="button" disabled={buildIndex === 0 || checkpointBusy} onClick={() => openCheckpoint(buildIndex - 1)}><FiChevronLeft aria-hidden="true" /> Previous problem</button><button type="button" disabled={nextProblemLesson < 0 || lessonLocked(nextProblemLesson) || checkpointBusy} title={nextProblemLesson < 0 ? 'This is the last problem in this chapter.' : lockReason(nextProblemLesson) || undefined} onClick={() => openCheckpoint(buildIndex + 1)}>Next problem <FiChevronRight aria-hidden="true" /></button></nav>
            </CheckpointBrief>
            {!checkpointPassed && !checkpointSkipped && <div className={styles.skipCheckpoint}><button type="button" disabled={checkpointBusy} onClick={skipCheckpoint}>Skip checkpoint</button><span>{checkpointBusy ? 'Wait for the current run or submission to finish, or stop it in the workspace.' : 'Continue reading and return to this problem later. Skipping does not count as a pass.'}</span></div>}
            <TopicExercises key={section.id} topics={section.topics} />
            </>}
          </div>
          <div id="reader-panel-overview" role="tabpanel" aria-labelledby="reader-tab-overview" hidden={readerTab !== 'overview'} tabIndex={0} className={styles.guide}>
            <h2>{chapter.title}</h2><p className={styles.lead}>{chapter.subtitle}</p><div className={styles.guideMeta}><span>{chapter.phase}</span><span><FiClock aria-hidden="true" /> {chapter.minutes} min guided work</span><span><FiBookOpen aria-hidden="true" /> {chapter.sections.length} lessons</span></div>
            <ChapterStudyPlan plan={chapter.studyPlan} />
            <h3>Learning objectives</h3><ul className={styles.outcomes}>{chapter.outcomes.map((item) => <li key={item}><FiCheck /><span>{item}</span></li>)}</ul>
            <details className={styles.prerequisites}><summary>Before you begin</summary><ul>{chapter.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul></details>
            <p><Link href="/learn/os/reference">Search the detailed topic reference</Link> for table layouts, algorithms, and worked traces.</p><h3>Chapter contents</h3><ChapterOutline idPrefix="overview" chapter={chapter} lessonIndex={lessonIndex} readLessons={readLessons} guide={guide} state={state} gate={gate} onSelectLesson={goLesson} />
            <div className={styles.resources}><h3>References</h3>{chapter.sources.filter(source => !source.url.startsWith('/course/') || (state.read && chapterAttempted)).map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<FiExternalLink /></a>)}{state.read && chapterAttempted && <a href="/course/module-1-source.tar.gz" download><span><FiDownload /> Module 1 reference project: compare after your build</span><FiArrowRight /></a>}</div>
          </div>
          <div id="reader-panel-review" role="tabpanel" aria-labelledby="reader-tab-review" hidden={readerTab !== 'review'} tabIndex={0} className={styles.checkpoint}>
            <h2 id="checkpoint-heading" tabIndex={-1}>{completed ? 'Chapter complete' : 'Chapter progress'}</h2><p className={styles.lead}>Your lessons and checkpoint progress are saved on this device.</p>
            <div className={styles.checkpointSteps}>{steps.map((step, i) => <button key={step.label} onClick={step.action} className={step.done ? styles.stepComplete : ''}><span>{step.done ? <FiCheck /> : String(i + 1).padStart(2, '0')}</span><div><strong>{step.label}</strong><small>{step.detail}</small></div><FiArrowRight /></button>)}</div>
            <label className={styles.readCheck}><input type="checkbox" checked={!!state.read} onChange={(event) => update({ read: event.target.checked, lessons: event.target.checked ? chapter.sections.map((_, i) => i) : [], complete: false })} /><span>I have read the chapter and traced its worked examples.</span></label>
            {!ready && <div className={styles.remaining} id="chapter-remaining"><strong>Before you finish</strong><ul>{remaining.map(item => <li key={item}>{item}</li>)}</ul></div>}
            <button className={styles.completeButton} aria-describedby={!ready ? 'chapter-remaining' : undefined} disabled={!loaded || !ready || completed} onClick={() => update({ complete: true })}>{completed ? <><FiCheckCircle /> Chapter completed</> : <>Complete chapter <FiArrowRight /></>}</button>
            {skippedBuilds > 0 && <p className={styles.small} role="status">{skippedBuilds} checkpoint{skippedBuilds === 1 ? ' is' : 's are'} marked Skipped. You can keep reading and return to submit them later. Skipped tasks do not count as passed.</p>}
            <p className={styles.small}>Completion records the guided practice above. Building and validating these ideas in your full kernel is a separate milestone.</p>
            {guide.kind === 'project' && <details className={styles.experiments}><summary>Further experiments <span>Optional</span></summary><p>Use these cases to review or extend your experiments. Some require additional kernel facilities. Record a case after you have run it; these notes do not affect chapter completion or independently verify your kernel. Editing your code clears them.</p><fieldset><legend>Cases you have tried</legend>{chapter.challenge.checks.map((text, index) => <label key={text}><input type="checkbox" checked={(state.checks || []).includes(index)} onChange={() => update({ checks: (state.checks || []).includes(index) ? state.checks.filter(item => item !== index) : [...(state.checks || []), index] })} /><span>{text}</span></label>)}</fieldset></details>}
            {!storageAvailable && <p role="status">Browser storage is unavailable. Download your code before leaving.</p>}
            <div className={styles.carry}><h3>Apply it to your project</h3><p>{chapter.nextBuild}</p></div>
            {next && <Link prefetch={false} className={styles.nextChapter} href={`/learn/os/${next.slug}`}><div><small>Next chapter</small><strong>{next.title}</strong></div><FiArrowRight aria-hidden="true" /></Link>}
          </div>
        </div>
        <footer className={styles.lessonFooter}>
          <button className={styles.previousLesson} disabled={readerTab === 'lesson' && lessonIndex === 0} onClick={() => readerTab !== 'lesson' ? selectReaderTab('lesson') : goLesson(lessonIndex - 1)}>
            <FiChevronLeft aria-hidden="true" /><span className={styles.fullAction}>{previousLessonLabel}</span><span className={styles.shortAction}>Back</span>
          </button>
          <span className={styles.lessonCount}>{readerTab === 'problem' ? `${buildIndex + 1} / ${guide.steps.length}` : `${lessonIndex + 1} / ${chapter.sections.length}`}</span>
          <button className={styles.nextLesson} onClick={furtherPractice && readerTab === 'problem' ? () => selectReaderTab('lesson') : readerTab === 'lesson' ? completeLesson : readerTab === 'problem' ? checkpointPassed || checkpointSkipped ? completeLesson : writeSolution : () => selectReaderTab('lesson')}>
            <span className={styles.fullAction}>{nextLessonLabel}</span><span className={styles.shortAction}>{shortNextLabel}</span><FiArrowRight aria-hidden="true" />
          </button>
        </footer>
      </section>
      <div hidden={!workspaceOpen} role="separator" aria-label="Resize reading and coding panes" aria-controls="chapter-reading" aria-orientation="vertical" aria-valuemin={35} aria-valuemax={60} aria-valuenow={Math.round(split)} tabIndex={0} className={styles.divider} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDragging(true); }} onPointerMove={drag} onPointerUp={(event) => { setDragging(false); event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => setDragging(false)} onKeyDown={resizeKey} onDoubleClick={() => resize(45)} title="Drag to resize; arrow keys adjust; double-click to reset"><span /></div>
      <section id="chapter-practice" hidden={!workspaceOpen} className={styles.practice} aria-label="Interactive workspace">
        <h2 className={styles.srOnly}>Interactive workspace</h2>
        <div className={styles.paneTop}><Tabs id="practice" label="Practice tools" items={practiceTabs} active={practiceTab} onChange={openPractice} /><div className={styles.workspaceActions}><button ref={mobileReadSwitch} className={styles.paneSwitch} type="button" aria-controls="chapter-reading" onClick={() => switchMobilePane('reading')}><FiBookOpen aria-hidden="true" /><span>{mobileReadingLabel}</span></button><button className={styles.pinButton} aria-pressed={workspacePinned} aria-label="Keep workspace open while reading" title="Keep workspace open while reading" onClick={() => setWorkspacePinned(!workspacePinned)}><FiAnchor /></button><button className={styles.focusButton} onClick={() => setFocusMode(!focusMode)} aria-label={focusMode ? 'Restore split view' : 'Focus on code'} title={focusMode ? 'Restore split view' : 'Focus on code'}>{focusMode ? <FiMinimize2 /> : <FiMaximize2 />}</button><button className={styles.closeWorkspace} onClick={closeWorkspace} aria-label="Close workspace" title="Close workspace"><FiX /></button></div></div>
        <div ref={practiceBody} className={styles.practiceBody}>
          <div id="practice-panel-machine" role="tabpanel" aria-labelledby="practice-tab-machine" hidden={practiceTab !== 'machine'} className={styles.machinePanel}>
            <section id="machine-lab" tabIndex={-1} className={styles.machineContainer} aria-label="Project editor and x86 emulator">{workspaceMounted && <BootMachine chapterSlug={chapter.slug} exercise={chapter.assembly} guided={{ ...guide, step: buildStep, stepIndex: buildIndex, stepCount: guide.steps.length, canRun: loaded && !blockedLesson, ready: loaded && !blockedLesson && checkpointReady && readerTab === 'problem' && !furtherPractice, attempted: sectionAttempted, sectionTitle: chapter.sections.find(item => item.id === buildStep.sectionId)?.title, onAttempt: recordAttempt, onBoot: () => update({ buildRuns: [...new Set([...(state.buildRuns || []), buildIndex])] }), onPassed: recordBuild, onContinue: completeLesson, onSkip: skipCheckpoint, onBusyChange: onCheckpointBusyChange, passed: checkpointPassed, skipped: checkpointSkipped }} onSourceChange={(code) => update({ code, checks: [], complete: false })} challengeEnabled={machinePractice} onSolved={() => update({ assembly: true })} onInvalidate={invalidateBuild} />}</section>
          </div>
          <div ref={practiceScroll} className={styles.practiceScroll} hidden={practiceTab === 'machine'}>

            {!machinePractice && <div id="practice-panel-explore" role="tabpanel" aria-labelledby="practice-tab-explore" hidden={practiceTab !== 'explore'} tabIndex={0}><section id="experiment" tabIndex={-1}>{labContext && <p className={styles.modelContext}>{labContext}</p>}<ConceptLab type={chapter.lab} onSolved={() => update({ lab: true })} />{state.lab && <p className={styles.modelSolved} role="status"><FiCheckCircle /> Prediction checked. Return to the lesson when you are ready.</p>}</section></div>}
          </div>
        </div>
      </section>
    </div>
    <dialog ref={dialog} className={styles.curriculumDialog} aria-labelledby="curriculum-heading" onKeyDownCapture={(event) => { if (event.key === 'Escape') { event.preventDefault(); closeCurriculum(); } }} onClose={() => curriculumTrigger.current?.focus()} onClick={(event) => { if (event.target === dialog.current) closeCurriculum(); }}>
      <div className={styles.dialogInner}>
        <header><h2 id="curriculum-heading">Course contents</h2><button onClick={closeCurriculum} aria-label="Close curriculum"><FiX /></button></header>
        <label className={styles.chapterSearch}><span className={styles.srOnly}>Search course topics</span><input type="search" value={chapterQuery} onChange={(event) => setChapterQuery(event.target.value)} placeholder="Search GDT, IDT, paging, registers…" autoComplete="off" /></label>
        {searching && <p className={styles.dialogSearchStatus} role="status">{catalogLoading ? 'Loading topic index…' : catalogError ? 'Search could not load.' : `${matchingTopics.length} matching lessons and topics`}{catalogError && <> <Link prefetch={false} href={`/learn/os/reference?q=${encodeURIComponent(chapterQuery)}`}>Search the topic reference</Link></>}</p>}
        <nav aria-label={searching ? 'Topic search results' : 'Course curriculum'}>
          {searching ? matchingTopics.slice(0, 40).map(item => <Link prefetch={false} className={styles.chapterResult} key={item.id} href={item.href} onClick={event => chooseTopic(event, item)}><span><strong>{item.title}</strong><small>{item.chapterTitle} · {item.kind === 'topic' ? 'Topic reference' : 'Lesson'}</small></span><FiChevronRight aria-hidden="true" /></Link>) : roadmap.map((item, i) => <div key={item.slug}>{(i === 0 || roadmap[i - 1].phase !== item.phase) && <h3>{item.phase}</h3>}<button aria-current={item.slug === chapter.slug ? 'page' : undefined} onClick={() => chooseChapter(item.slug)}><span>{isChapterComplete(item, progress[item.slug]) ? <FiCheck /> : item.id}</span><span>{item.title}<small>{item.lessons} lessons</small></span><FiChevronRight /></button></div>)}
          {searching && !catalogLoading && !catalogError && !matchingTopics.length && <p className={styles.empty}>No results for “{chapterQuery}”. Try a topic such as “interrupt”, “paging”, or “stack”.</p>}
          {searching && matchingTopics.length > 40 && <p className={styles.dialogSearchStatus}>Showing the first 40 results. Add another word to narrow your search.</p>}
        </nav>
        <footer><Link prefetch={false} href="/learn/os">All chapters</Link><Link prefetch={false} href="/learn/os/reference">Browse topics <FiArrowRight /></Link></footer>
      </div>
    </dialog>
  </>;
}
export function getStaticPaths() { return { paths: chapters.map((chapter) => ({ params: { slug: chapter.slug } })), fallback: false }; }
export function getStaticProps({ params }) {
  const index = chapters.findIndex((chapter) => chapter.slug === params.slug);
  const exercise = getCExerciseTests(chapters[index]);
  const guide = guidedAssemblyBySlug[params.slug] ? { kind: 'assembly', ...guidedAssemblyBySlug[params.slug] } : params.slug === 'bootloading' ? guidedKernel : guidedUefiBySlug[params.slug] || makeProjectGuide(chapters[index]);
  const aids = assemblyReadingAids[params.slug] || systemsReadingAids[params.slug] || {};
  return { props: { chapter: { ...chapters[index], sections: chapters[index].sections.map(section => ({ ...section, ...(aids[section.id] ? { aid: aids[section.id] } : {}) })), ...(exercise ? { challenge: { ...chapters[index].challenge, starter: exercise.starter, solution: exercise.reference } } : {}), guide: { ...guide, steps: guide.steps.map((step, stepIndex) => ({ ...step, brief: makeCheckpointBrief(chapters[index], guide, step, stepIndex) })) } }, roadmap: chapters.map(chapterSummary), previous: index > 0 ? chapterSummary(chapters[index - 1]) : null, next: index + 1 < chapters.length ? chapterSummary(chapters[index + 1]) : null } };
}
