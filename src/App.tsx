import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MasteryMatrix } from './components/MasteryMatrix';
import { MetricsStrip } from './components/MetricsStrip';
import { QuestionLogger } from './components/QuestionLogger';
import { ScoreEstimator } from './components/ScoreEstimator';
import { SessionLog } from './components/SessionLog';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TopBar } from './components/TopBar';
import { SAT_SECTIONS, SUBTYPE_HOTKEYS } from './data/satTaxonomy';
import type {
  ActiveView,
  DifficultyCode,
  LogFilter,
  MatrixFilter,
  QuestionEntry,
  SectionId,
  ThemeMode,
  WorkbenchState,
} from './types/sat';
import { estimateCompositeSatScore } from './utils/satScoring';
import {
  exportSessionCsv,
  exportWorkbenchJson,
  loadThemePreference,
  loadWorkbenchState,
  makeDefaultSession,
  normalizeWorkbenchState,
  saveThemePreference,
  saveWorkbenchState,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<WorkbenchState>(() => loadWorkbenchState());
  const [activeView, setActiveView] = useState<ActiveView>(() => state.activeSection);
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemePreference());
  const [qbId, setQbId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [lastPulse, setLastPulse] = useState<'right' | 'wrong' | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  useEffect(() => {
    saveWorkbenchState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const activeSectionObj = SAT_SECTIONS[state.activeSection];
  const activeSession = useMemo(
    () => state.sessions.find((s) => s.id === state.activeSessionId) || state.sessions[0],
    [state.sessions, state.activeSessionId],
  );

  const selection = state.selectionBySection[state.activeSection];
  const selectedGroup = useMemo(
    () =>
      activeSectionObj.groups.find((g) => g.id === selection.groupId) ||
      activeSectionObj.groups[0],
    [activeSectionObj, selection.groupId],
  );
  const selectedSubtype = selectedGroup.subtypes.includes(selection.subtype)
    ? selection.subtype
    : selectedGroup.subtypes[0];

  const entryCountsBySession = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of state.entries) {
      counts[entry.sessionId] = (counts[entry.sessionId] || 0) + 1;
    }
    return counts;
  }, [state.entries]);

  const activeSessionEntries = useMemo(
    () => state.entries.filter((e) => e.sessionId === state.activeSessionId),
    [state.entries, state.activeSessionId],
  );

  const rwSessionCount = useMemo(
    () => activeSessionEntries.filter((e) => e.section === 'rw').length,
    [activeSessionEntries],
  );
  const mathSessionCount = useMemo(
    () => activeSessionEntries.filter((e) => e.section === 'math').length,
    [activeSessionEntries],
  );

  const sectionAllEntries = useMemo(
    () => state.entries.filter((e) => e.section === state.activeSection),
    [state.entries, state.activeSection],
  );
  const sectionSessionEntries = useMemo(
    () => sectionAllEntries.filter((e) => e.sessionId === state.activeSessionId),
    [sectionAllEntries, state.activeSessionId],
  );

  const sessionEstimate = useMemo(
    () => estimateCompositeSatScore(activeSessionEntries, 'auto'),
    [activeSessionEntries],
  );

  const estimatedScoreLabel = useMemo(() => {
    if (sessionEstimate.totalScore !== null) return String(sessionEstimate.totalScore);
    if (sessionEstimate.rw.score !== null) return `${sessionEstimate.rw.score}`;
    if (sessionEstimate.math.score !== null) return `${sessionEstimate.math.score}`;
    return null;
  }, [sessionEstimate]);

  const switchSection = useCallback((sectionId: SectionId) => {
    setActiveView(sectionId);
    setState((prev) => {
      if (prev.activeSection === sectionId) return prev;
      const allowedChoices = SAT_SECTIONS[sectionId].choices;
      return {
        ...prev,
        activeSection: sectionId,
        selectedChoice: allowedChoices.includes(prev.selectedChoice) ? prev.selectedChoice : '',
      };
    });
  }, []);

  const handleChangeView = useCallback(
    (view: ActiveView) => {
      if (view === 'score') {
        setActiveView('score');
      } else {
        switchSection(view);
      }
    },
    [switchSection],
  );

  const handlePracticeDomain = useCallback((sectionId: SectionId, groupId: string) => {
    setActiveView(sectionId);
    setState((prev) => {
      const sec = SAT_SECTIONS[sectionId];
      const group = sec.groups.find((g) => g.id === groupId) || sec.groups[0];
      const allowedChoices = sec.choices;
      return {
        ...prev,
        activeSection: sectionId,
        selectedChoice: allowedChoices.includes(prev.selectedChoice) ? prev.selectedChoice : '',
        selectionBySection: {
          ...prev.selectionBySection,
          [sectionId]: {
            groupId: group.id,
            subtype: group.subtypes[0],
          },
        },
      };
    });
  }, []);

  const selectGroup = useCallback((groupId: string) => {
    setState((prev) => {
      const sec = SAT_SECTIONS[prev.activeSection];
      const group = sec.groups.find((g) => g.id === groupId);
      if (!group) return prev;
      const cur = prev.selectionBySection[prev.activeSection];
      return {
        ...prev,
        selectionBySection: {
          ...prev.selectionBySection,
          [prev.activeSection]: {
            groupId: group.id,
            subtype: group.subtypes.includes(cur.subtype) ? cur.subtype : group.subtypes[0],
          },
        },
      };
    });
  }, []);

  const selectSubtype = useCallback((subtypeName: string) => {
    setState((prev) => {
      const sec = SAT_SECTIONS[prev.activeSection];
      const group = sec.groups.find((g) => g.subtypes.includes(subtypeName));
      if (!group) return prev;
      return {
        ...prev,
        selectionBySection: {
          ...prev.selectionBySection,
          [prev.activeSection]: {
            groupId: group.id,
            subtype: subtypeName,
          },
        },
      };
    });
  }, []);

  const logVerdict = useCallback(
    (isRight: boolean) => {
      const entry: QuestionEntry = {
        id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        sessionId: state.activeSessionId,
        section: activeSectionObj.id,
        groupId: selectedGroup.id,
        groupName: selectedGroup.name,
        subtype: selectedSubtype,
        isRight,
        qbId: qbId.trim(),
        choice: state.selectedChoice,
        difficulty: state.selectedDifficulty,
        timestamp: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        entries: [...prev.entries, entry],
      }));
      setQbId('');

      setLastPulse(isRight ? 'right' : 'wrong');
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => setLastPulse(null), 140);

      showToast(`${activeSectionObj.shortLabel} · ${isRight ? 'Right' : 'Wrong'} · ${selectedSubtype}`);
    },
    [
      activeSectionObj,
      qbId,
      selectedGroup.id,
      selectedGroup.name,
      selectedSubtype,
      showToast,
      state.activeSessionId,
      state.selectedChoice,
      state.selectedDifficulty,
    ],
  );

  const undoLastInSession = useCallback(() => {
    setState((prev) => {
      let removeIndex = -1;
      for (let i = prev.entries.length - 1; i >= 0; i--) {
        if (prev.entries[i].sessionId === prev.activeSessionId) {
          removeIndex = i;
          break;
        }
      }
      if (removeIndex === -1) return prev;
      const removed = prev.entries[removeIndex];
      const nextEntries = [...prev.entries];
      nextEntries.splice(removeIndex, 1);
      showToast(`Undid ${removed.isRight ? 'Right' : 'Wrong'} · ${removed.subtype}`);
      return { ...prev, entries: nextEntries };
    });
  }, [showToast]);

  const deleteEntry = useCallback(
    (entryId: string) => {
      setState((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
      }));
      showToast('Entry removed');
    },
    [showToast],
  );

  const createSession = useCallback(
    (name: string) => {
      setState((prev) => {
        const sess = makeDefaultSession(prev.sessions.length + 1, name);
        showToast(`Created ${sess.name}`);
        return {
          ...prev,
          sessions: [sess, ...prev.sessions],
          activeSessionId: sess.id,
        };
      });
    },
    [showToast],
  );

  const renameSession = useCallback(
    (sessionId: string, newName: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === sessionId ? { ...s, name: newName } : s)),
      }));
      showToast(`Renamed to ${newName}`);
    },
    [showToast],
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        const target = prev.sessions.find((s) => s.id === sessionId);
        const remainingSessions = prev.sessions.filter((s) => s.id !== sessionId);
        const remainingEntries = prev.entries.filter((e) => e.sessionId !== sessionId);

        if (remainingSessions.length === 0) {
          const fresh = makeDefaultSession(1);
          showToast(target ? `Deleted "${target.name}"` : 'Session reset');
          return {
            ...prev,
            sessions: [fresh],
            activeSessionId: fresh.id,
            entries: remainingEntries,
          };
        }

        const nextActiveId =
          prev.activeSessionId === sessionId ? remainingSessions[0].id : prev.activeSessionId;

        showToast(target ? `Deleted "${target.name}"` : 'Session deleted');
        return {
          ...prev,
          sessions: remainingSessions,
          activeSessionId: nextActiveId,
          entries: remainingEntries,
        };
      });
    },
    [showToast],
  );

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const normalized = normalizeWorkbenchState(parsed);
          setState(normalized);
          showToast(`Restored ${normalized.entries.length} entries`);
        } catch {
          showToast('Invalid JSON backup file');
        }
      };
      reader.readAsText(file);
    },
    [showToast],
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (shortcutsOpen || activeView === 'score') return;

      if (e.key === '\\') {
        e.preventDefault();
        switchSection(state.activeSection === 'rw' ? 'math' : 'rw');
        return;
      }

      const key = e.key.toUpperCase();

      if (key === '1' || key === '2' || key === '3' || key === '4') {
        const grp = activeSectionObj.groups[Number(key) - 1];
        if (grp) {
          e.preventDefault();
          selectGroup(grp.id);
        }
        return;
      }

      const subIdx = SUBTYPE_HOTKEYS.indexOf(key as (typeof SUBTYPE_HOTKEYS)[number]);
      if (subIdx !== -1 && selectedGroup.subtypes[subIdx]) {
        e.preventDefault();
        selectSubtype(selectedGroup.subtypes[subIdx]);
        return;
      }

      if (key === 'J' || e.key === 'ArrowRight') {
        e.preventDefault();
        logVerdict(true);
        return;
      }

      if (key === 'K' || e.key === 'ArrowLeft') {
        e.preventDefault();
        logVerdict(false);
        return;
      }

      if (key === 'Z') {
        e.preventDefault();
        undoLastInSession();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeView,
    activeSectionObj.groups,
    logVerdict,
    selectGroup,
    selectSubtype,
    selectedGroup.subtypes,
    shortcutsOpen,
    state.activeSection,
    switchSection,
    undoLastInSession,
  ]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-150">
      <TopBar
        activeView={activeView}
        rwCount={rwSessionCount}
        mathCount={mathSessionCount}
        estimatedScoreLabel={estimatedScoreLabel}
        sessions={state.sessions}
        activeSession={activeSession}
        entryCountsBySession={entryCountsBySession}
        theme={theme}
        onChangeView={handleChangeView}
        onSelectSession={(sessionId) =>
          setState((prev) => ({ ...prev, activeSessionId: sessionId }))
        }
        onCreateSession={createSession}
        onRenameSession={renameSession}
        onDeleteSession={deleteSession}
        onExportJson={() => {
          exportWorkbenchJson(state);
          showToast('Exported JSON backup');
        }}
        onImportJson={handleImportJson}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 py-5 sm:px-6">
        {activeView === 'score' ? (
          <ScoreEstimator
            activeSession={activeSession}
            sessionEntries={activeSessionEntries}
            allEntries={state.entries}
            onPracticeDomain={handlePracticeDomain}
          />
        ) : (
          <>
            <MetricsStrip
              section={activeSectionObj}
              sectionAllEntries={sectionAllEntries}
              sectionSessionEntries={sectionSessionEntries}
              totalSessionCount={activeSessionEntries.length}
              totalAllCount={state.entries.length}
            />

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[430px_minmax(0,1fr)]">
              <QuestionLogger
                section={activeSectionObj}
                selectedGroup={selectedGroup}
                selectedSubtype={selectedSubtype}
                sectionAllEntries={sectionAllEntries}
                activeSessionName={activeSession.name}
                canUndo={activeSessionEntries.length > 0}
                qbId={qbId}
                selectedChoice={state.selectedChoice}
                selectedDifficulty={state.selectedDifficulty}
                lastPulse={lastPulse}
                onSelectGroup={selectGroup}
                onSelectSubtype={selectSubtype}
                onChangeQbId={setQbId}
                onToggleChoice={(choice) =>
                  setState((prev) => ({
                    ...prev,
                    selectedChoice: prev.selectedChoice === choice ? '' : choice,
                  }))
                }
                onToggleDifficulty={(difficulty: DifficultyCode) =>
                  setState((prev) => ({
                    ...prev,
                    selectedDifficulty: prev.selectedDifficulty === difficulty ? '' : difficulty,
                  }))
                }
                onLogVerdict={logVerdict}
                onUndo={undoLastInSession}
              />

              <div className="flex min-w-0 flex-col gap-5">
                <MasteryMatrix
                  section={activeSectionObj}
                  selectedSubtype={selectedSubtype}
                  sectionAllEntries={sectionAllEntries}
                  sectionSessionEntries={sectionSessionEntries}
                  filter={state.matrixFilter}
                  onChangeFilter={(matrixFilter: MatrixFilter) =>
                    setState((prev) => ({ ...prev, matrixFilter }))
                  }
                  onSelectSubtype={selectSubtype}
                />

                <SessionLog
                  sessionEntries={activeSessionEntries}
                  logFilter={state.logFilter}
                  onChangeLogFilter={(logFilter: LogFilter) =>
                    setState((prev) => ({ ...prev, logFilter }))
                  }
                  onDeleteEntry={deleteEntry}
                  onExportCsv={() => {
                    exportSessionCsv(activeSessionEntries, activeSession.name);
                    showToast('Exported session CSV');
                  }}
                  onCheckScore={() => setActiveView('score')}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Quiet Toast Feedback */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-4 right-4 z-50 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[12px] font-medium text-[var(--ink-primary)] shadow-md transition-all duration-150 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
        }`}
      >
        {toast}
      </div>
    </div>
  );
}
