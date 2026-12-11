import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  Download,
  Gauge,
  Keyboard,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ActiveView, StudySession, ThemeMode } from '../types/sat';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  activeView: ActiveView;
  rwCount: number;
  mathCount: number;
  estimatedScoreLabel: string | null;
  sessions: StudySession[];
  activeSession: StudySession;
  entryCountsBySession: Record<string, number>;
  theme: ThemeMode;
  onChangeView: (view: ActiveView) => void;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: (name: string) => void;
  onRenameSession: (sessionId: string, newName: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
}

export function TopBar({
  activeView,
  rwCount,
  mathCount,
  estimatedScoreLabel,
  sessions,
  activeSession,
  entryCountsBySession,
  theme,
  onChangeView,
  onSelectSession,
  onCreateSession,
  onRenameSession,
  onDeleteSession,
  onExportJson,
  onImportJson,
  onToggleTheme,
  onOpenShortcuts,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setCreatingNew(false);
        setRenamingId(null);
        setConfirmDeleteId(null);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (creatingNew) {
      newInputRef.current?.focus();
    }
  }, [creatingNew]);

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    onCreateSession(newName);
    setNewName('');
    setCreatingNew(false);
    setMenuOpen(false);
  }

  function handleRenameSubmit(sessionId: string) {
    const trimmed = renameValue.trim();
    if (trimmed) {
      onRenameSession(sessionId, trimmed);
    }
    setRenamingId(null);
  }

  function handleNewSessionButtonClick() {
    setMenuOpen(true);
    setCreatingNew(true);
    setRenamingId(null);
    setConfirmDeleteId(null);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
            SAT Workbench
          </span>
        </div>

        {/* Zone 2: Primary Section Navigation */}
        <nav aria-label="Workspace View" className="flex h-full items-stretch gap-5 sm:gap-7">
          <button
            type="button"
            onClick={() => onChangeView('rw')}
            className={`relative flex items-center gap-2 border-b-2 px-1 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'rw'
                ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span>Reading &amp; Writing</span>
            <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">{rwCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('math')}
            className={`relative flex items-center gap-2 border-b-2 px-1 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'math'
                ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span>Math</span>
            <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">{mathCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('score')}
            className={`relative flex items-center gap-2 border-b-2 px-1 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'score'
                ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Gauge className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span>SAT Score</span>
            {estimatedScoreLabel && (
              <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                {estimatedScoreLabel}
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Session Control & Utility Actions */}
        <div className="relative flex items-center gap-2 shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setCreatingNew(false);
              setRenamingId(null);
              setConfirmDeleteId(null);
            }}
            aria-expanded={menuOpen}
            aria-haspopup="true"
            className="flex h-8 items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer whitespace-nowrap"
          >
            <span className="max-w-[130px] truncate">{activeSession.name}</span>
            <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
              {entryCountsBySession[activeSession.id] || 0}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          </button>

          <button
            type="button"
            onClick={handleNewSessionButtonClick}
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--ink-primary)] px-3 text-[12.5px] font-medium text-[var(--bg-surface)] transition-opacity duration-150 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New session</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {/* Session Manager Popover */}
          {menuOpen && (
            <div className="absolute right-0 top-10 z-50 w-80 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-lg">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3.5 py-2.5">
                <span className="text-[12px] font-semibold text-[var(--ink-primary)]">
                  Study sessions
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(true);
                    setRenamingId(null);
                    setConfirmDeleteId(null);
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create</span>
                </button>
              </div>

              {creatingNew && (
                <form
                  onSubmit={handleCreateSubmit}
                  className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5"
                >
                  <input
                    ref={newInputRef}
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={`Session ${sessions.length + 1}`}
                    maxLength={40}
                    className="h-7 flex-1 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-[12.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="h-7 rounded bg-[var(--ink-primary)] px-2.5 text-[12px] font-medium text-[var(--bg-surface)] hover:opacity-90 cursor-pointer"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      setNewName('');
                    }}
                    aria-label="Cancel new session"
                    className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}

              <div className="max-h-60 divide-y divide-[var(--border-hairline)] overflow-y-auto">
                {sessions.map((sess) => {
                  const isActive = sess.id === activeSession.id;
                  const count = entryCountsBySession[sess.id] || 0;
                  const isRenaming = renamingId === sess.id;
                  const isConfirmingDelete = confirmDeleteId === sess.id;

                  return (
                    <div
                      key={sess.id}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2 transition-colors ${
                        isActive ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-subtle)]/60'
                      }`}
                    >
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleRenameSubmit(sess.id);
                          }}
                          className="flex flex-1 items-center gap-1.5"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            maxLength={40}
                            className="h-7 flex-1 rounded border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-[12.5px] text-[var(--ink-primary)] outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Save name"
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--right-ink)] hover:bg-[var(--right-bg)] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            aria-label="Cancel rename"
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : isConfirmingDelete ? (
                        <div className="flex flex-1 items-center justify-between gap-2">
                          <span className="text-[12px] text-[var(--wrong-ink)] font-medium truncate">
                            Delete “{sess.name}”?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSession(sess.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-[var(--wrong-ink)] px-2 py-0.5 text-[11px] font-medium text-white cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSession(sess.id);
                              setMenuOpen(false);
                            }}
                            className="flex flex-1 items-center justify-between gap-2 text-left min-w-0 cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  isActive ? 'bg-[var(--accent)]' : 'bg-transparent'
                                }`}
                              />
                              <span
                                className={`truncate text-[12.5px] ${
                                  isActive
                                    ? 'font-semibold text-[var(--ink-primary)]'
                                    : 'font-medium text-[var(--ink-secondary)]'
                                }`}
                              >
                                {sess.name}
                              </span>
                            </span>
                            <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)] shrink-0">
                              {count}
                            </span>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(sess.id);
                                setRenameValue(sess.name);
                                setConfirmDeleteId(null);
                              }}
                              title="Rename session"
                              aria-label={`Rename ${sess.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(sess.id);
                                setRenamingId(null);
                              }}
                              title="Delete session"
                              aria-label={`Delete ${sess.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--wrong-bg)] hover:text-[var(--wrong-ink)] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3.5 py-2">
                <button
                  type="button"
                  onClick={() => {
                    onExportJson();
                    setMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>Backup JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <Upload className="h-3 w-3" />
                  <span>Restore JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportJson(file);
                      e.target.value = '';
                      setMenuOpen(false);
                    }
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
