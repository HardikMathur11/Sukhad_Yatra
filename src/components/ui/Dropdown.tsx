import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  description?: string;
}

export interface DropdownProps {
  label?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select option',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative space-y-1.5 ${className}`}>
      {label && <span className="block text-xs font-semibold text-[var(--fm-text)]">{label}</span>}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[#176B52]/50 text-left flex items-center justify-between gap-2 text-xs sm:text-sm font-medium text-[var(--fm-text)] transition-colors cursor-pointer"
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--fm-text-secondary)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-40 mt-1.5 w-full max-h-60 overflow-auto rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-[0_12px_28px_rgba(16,76,59,0.12)] py-1"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#176B52]/10 text-[#104C3B] font-semibold'
                      : 'text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)]'
                  }`}
                >
                  <span className="block truncate">{opt.label}</span>
                  {opt.description && (
                    <span className="block text-[11px] text-[var(--fm-text-secondary)] truncate">
                      {opt.description}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
