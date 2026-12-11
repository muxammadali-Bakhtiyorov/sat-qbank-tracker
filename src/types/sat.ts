export type SectionId = 'rw' | 'math';

export type DifficultyCode = '' | 'E' | 'M' | 'H';

export type MatrixFilter = 'all' | 'weak' | 'active';

export type LogFilter = 'all' | 'wrong';

export type ThemeMode = 'light' | 'dark';

export type ActiveView = SectionId | 'score';

export interface DomainGroup {
  id: string;
  name: string;
  key: string;
  weight: number;
  questionRange: string;
  description: string;
  subtypes: string[];
}

export interface SectionDefinition {
  id: SectionId;
  label: string;
  shortLabel: string;
  totalQuestions: number;
  scoredQuestions: number;
  moduleSplit: string;
  choices: string[];
  groups: DomainGroup[];
}

export interface StudySession {
  id: string;
  name: string;
  createdAt: number;
}

export interface QuestionEntry {
  id: string;
  sessionId: string;
  section: SectionId;
  groupId: string;
  groupName: string;
  subtype: string;
  isRight: boolean;
  qbId: string;
  choice: string;
  difficulty: DifficultyCode;
  timestamp: number;
}

export interface SectionSelection {
  groupId: string;
  subtype: string;
}

export interface WorkbenchState {
  sessions: StudySession[];
  activeSessionId: string;
  entries: QuestionEntry[];
  activeSection: SectionId;
  selectionBySection: Record<SectionId, SectionSelection>;
  selectedChoice: string;
  selectedDifficulty: DifficultyCode;
  matrixFilter: MatrixFilter;
  logFilter: LogFilter;
}

export interface AccuracyStats {
  total: number;
  right: number;
  wrong: number;
  pct: number | null;
}
