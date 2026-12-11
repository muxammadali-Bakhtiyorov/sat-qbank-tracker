import { SAT_SECTIONS } from '../data/satTaxonomy';
import type {
  DifficultyCode,
  QuestionEntry,
  SectionId,
  StudySession,
  ThemeMode,
  WorkbenchState,
} from '../types/sat';

export const STORAGE_KEY = 'sat_qbank_workbench_v3';
export const THEME_STORAGE_KEY = 'sat_workbench_theme_v1';

export function makeDefaultSession(index = 1, customName?: string): StudySession {
  return {
    id: `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName?.trim() || `Session ${index}`,
    createdAt: Date.now(),
  };
}

export function createInitialState(): WorkbenchState {
  const first = makeDefaultSession(1);
  return {
    sessions: [first],
    activeSessionId: first.id,
    entries: [],
    activeSection: 'rw',
    selectionBySection: {
      rw: {
        groupId: SAT_SECTIONS.rw.groups[0].id,
        subtype: SAT_SECTIONS.rw.groups[0].subtypes[0],
      },
      math: {
        groupId: SAT_SECTIONS.math.groups[0].id,
        subtype: SAT_SECTIONS.math.groups[0].subtypes[0],
      },
    },
    selectedChoice: '',
    selectedDifficulty: '',
    matrixFilter: 'all',
    logFilter: 'all',
  };
}

export function normalizeWorkbenchState(raw: unknown): WorkbenchState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const parsed = raw as Partial<WorkbenchState>;

  const sessions: StudySession[] =
    Array.isArray(parsed.sessions) && parsed.sessions.length > 0
      ? parsed.sessions
          .filter((s): s is StudySession => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string'))
          .map((s) => ({
            id: s.id,
            name: s.name,
            createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
          }))
      : base.sessions;

  const validSessions = sessions.length > 0 ? sessions : base.sessions;
  const activeSessionId = validSessions.some((s) => s.id === parsed.activeSessionId)
    ? (parsed.activeSessionId as string)
    : validSessions[0].id;

  const entries: QuestionEntry[] = Array.isArray(parsed.entries)
    ? parsed.entries
        .filter((e): e is QuestionEntry => Boolean(e && typeof e.id === 'string' && typeof e.subtype === 'string'))
        .map((e) => ({
          id: e.id,
          sessionId: typeof e.sessionId === 'string' ? e.sessionId : activeSessionId,
          section: e.section === 'math' ? 'math' : 'rw',
          groupId: typeof e.groupId === 'string' ? e.groupId : SAT_SECTIONS[e.section === 'math' ? 'math' : 'rw'].groups[0].id,
          groupName: typeof e.groupName === 'string' ? e.groupName : '',
          subtype: e.subtype,
          isRight: Boolean(e.isRight),
          qbId: typeof e.qbId === 'string' ? e.qbId : '',
          choice: typeof e.choice === 'string' ? e.choice : '',
          difficulty: (['E', 'M', 'H'].includes(e.difficulty as string) ? e.difficulty : '') as DifficultyCode,
          timestamp: typeof e.timestamp === 'number' ? e.timestamp : Date.now(),
        }))
    : [];

  const activeSection: SectionId = parsed.activeSection === 'math' ? 'math' : 'rw';

  const selectionBySection: WorkbenchState['selectionBySection'] = {
    rw: { ...base.selectionBySection.rw },
    math: { ...base.selectionBySection.math },
  };

  for (const secKey of ['rw', 'math'] as const) {
    const secDef = SAT_SECTIONS[secKey];
    const savedSel = parsed.selectionBySection?.[secKey];
    const grp = secDef.groups.find((g) => g.id === savedSel?.groupId) || secDef.groups[0];
    const sub = savedSel?.subtype && grp.subtypes.includes(savedSel.subtype)
      ? savedSel.subtype
      : grp.subtypes[0];
    selectionBySection[secKey] = { groupId: grp.id, subtype: sub };
  }

  const validChoices = SAT_SECTIONS[activeSection].choices;
  const selectedChoice =
    typeof parsed.selectedChoice === 'string' && validChoices.includes(parsed.selectedChoice)
      ? parsed.selectedChoice
      : '';

  const selectedDifficulty: DifficultyCode = ['E', 'M', 'H'].includes(parsed.selectedDifficulty as string)
    ? (parsed.selectedDifficulty as DifficultyCode)
    : '';

  return {
    sessions: validSessions,
    activeSessionId,
    entries,
    activeSection,
    selectionBySection,
    selectedChoice,
    selectedDifficulty,
    matrixFilter:
      parsed.matrixFilter === 'weak' || parsed.matrixFilter === 'active' ? parsed.matrixFilter : 'all',
    logFilter: parsed.logFilter === 'wrong' ? 'wrong' : 'all',
  };
}

export function loadWorkbenchState(): WorkbenchState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeWorkbenchState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function saveWorkbenchState(state: WorkbenchState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadThemePreference(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage restriction
  }
}

export function exportSessionCsv(entries: QuestionEntry[], sessionName: string): void {
  const header = ['Timestamp', 'Session', 'Section', 'Question ID', 'Domain', 'Skill', 'Choice', 'Difficulty', 'Result'];
  const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;

  const rows = entries.map((e) => [
    new Date(e.timestamp).toISOString(),
    sessionName,
    e.section === 'math' ? 'Math' : 'Reading & Writing',
    e.qbId || '',
    e.groupName,
    e.subtype,
    e.choice || '',
    e.difficulty || '',
    e.isRight ? 'Right' : 'Wrong',
  ]);

  const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = sessionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'session';
  link.href = url;
  link.download = `sat-workbench-${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportWorkbenchJson(state: WorkbenchState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `sat-workbench-backup-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
