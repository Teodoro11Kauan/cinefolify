import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { springs } from '@/lib/motion';

export interface MenuItem {
  label: string;
  hint?: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

/** Menu suspenso simples (setas, Enter, Esc, clique fora). */
export function Menu({ trigger, items, label, align = 'end' }: { trigger: (props: { open: boolean; toggle: () => void; id: string }) => ReactNode; items: MenuItem[]; label: string; align?: 'start' | 'end' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const reduced = useReducedMotion();
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    setActive(Math.max(0, itemsRef.current.findIndex((i) => !i.disabled)));
    requestAnimationFrame(() => listRef.current?.focus());
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const move = (dir: 1 | -1) => {
    if (!items.length) return;
    let i = active;
    for (let n = 0; n < items.length; n++) {
      i = (i + dir + items.length) % items.length;
      if (!items[i].disabled) break;
    }
    setActive(i);
  };

  const select = (i: number) => {
    const item = items[i];
    if (!item || item.disabled) return;
    setOpen(false);
    item.onSelect();
  };

  return (
    <div ref={root} className="relative inline-block">
      {trigger({ open, toggle: () => setOpen((o) => !o), id })}
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={id}
            role="menu"
            aria-label={label}
            tabIndex={-1}
            aria-activedescendant={`${id}-${active}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                move(1);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                move(-1);
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                select(active);
              } else if (e.key === 'Escape' || e.key === 'Tab') {
                setOpen(false);
              }
            }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0 } : springs.snappy}
            className={cn(
              'absolute top-full z-popover mt-2 min-w-[220px] rounded-xl border border-border bg-bg-elevated p-1.5 shadow-strong outline-none',
              align === 'end' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
            )}
          >
            {items.map((item, i) => (
              <li
                key={item.label}
                id={`${id}-${i}`}
                role="menuitem"
                aria-disabled={item.disabled || undefined}
                onMouseEnter={() => setActive(i)}
                onClick={() => select(i)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-body-sm',
                  i === active ? 'bg-subtle text-fg' : 'text-fg',
                  item.disabled && 'cursor-not-allowed opacity-40'
                )}
              >
                {item.icon && <span className="text-fg-muted">{item.icon}</span>}
                <span className="flex-1">{item.label}</span>
                {item.hint && <span className="text-caption text-fg-muted">{item.hint}</span>}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
