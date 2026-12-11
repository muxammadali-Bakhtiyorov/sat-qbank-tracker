import { X } from 'lucide-react';
import { useEffect } from 'react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  { key: '\\', label: 'Switch Reading & Writing / Math' },
  { key: '1 – 4', label: 'Select domain group' },
  { key: 'Q – U', label: 'Select skill subtype' },
  { key: 'J / →', label: 'Log Right' },
  { key: 'K / ←', label: 'Log Wrong' },
  { key: 'Z', label: 'Undo last entry in session' },
  { key: '?', label: 'Toggle this shortcut guide' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div
        className="w-full max-w-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
          <h2 id="shortcuts-title" className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] px-4 py-1">
          {SHORTCUT_GROUPS.map((item) => (
            <div key={item.key} className="flex items-center justify-between py-2.5 text-[12.5px]">
              <span className="text-[var(--ink-secondary)]">{item.label}</span>
              <span className="font-mono-tabular text-[12px] font-medium text-[var(--ink-primary)]">
                {item.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
