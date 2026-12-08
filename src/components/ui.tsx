import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Info, X } from 'lucide-react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------ button */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export type ButtonSize = 'sm' | 'md' | 'lg';

export function btnClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', full = false): string {
  const base =
    'pressable inline-flex touch-manipulation items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 focus-ring disabled:cursor-not-allowed disabled:opacity-40 select-none';
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-11 px-3 text-[12px] sm:h-8',
    md: 'h-11 px-4 text-[13px] sm:h-10',
    lg: 'h-12 px-6 text-sm',
  };
  const variants: Record<ButtonVariant, string> = {
    primary:
      'btn-shine bg-[linear-gradient(180deg,#ff2418,#d40500)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-14px_rgba(225,6,0,0.9)] hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[0.985]',
    secondary:
      'bg-white/[0.045] text-white border border-white/[0.09] hover:-translate-y-px hover:bg-white/[0.07] hover:border-white/15 active:translate-y-0 active:scale-[0.99]',
    ghost: 'text-[#c3c9d6] hover:text-white hover:bg-white/[0.05]',
    danger:
      'bg-[#2c0e0f] text-[#ff9a92] border border-[#6a1a1a] hover:-translate-y-px hover:bg-[#3a1213] hover:text-[#ffb4ad] active:translate-y-0',
    gold: 'btn-shine bg-[linear-gradient(180deg,#f4cd6d,#dfae3f)] text-[#1f1700] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] hover:-translate-y-px hover:brightness-105 active:translate-y-0',
  };
  return cx(base, sizes[size], variants[variant], full && 'w-full');
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
  /** Shows a spinner and blocks the press while the action resolves. */
  loading?: boolean;
}

/**
 * Every button answers the same way: it lifts, catches a moving specular
 * highlight under the cursor, and compresses on press. The highlight is a
 * CSS-only layer fed by two custom properties, so there is no re-render.
 */
export function Button({ variant = 'secondary', size = 'md', full, className, loading, disabled, children, ...props }: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      {...props}
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onPointerMove={(event) => {
        const el = ref.current;
        if (!el || event.pointerType === 'touch') return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--pointer-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
        el.style.setProperty('--pointer-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
      }}
      className={cx(btnClass(variant, size, full), 'group/btn relative isolate overflow-hidden', className)}
    >
      {variant !== 'ghost' && (
        <span className="pointer-light absolute inset-0 z-0" aria-hidden />
      )}
      <span className={cx('relative z-10 inline-flex items-center justify-center gap-2', loading && 'opacity-0')}>
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 z-10 flex items-center justify-center">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/25 border-t-current" />
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------- panel */

export function Panel({
  children,
  className,
  title,
  subtitle,
  action,
  padded = true,
}: {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  padded?: boolean;
}) {
  return (
    <section className={cx('glass overflow-hidden rounded-xl', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.05] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && <h3 className="truncate text-[13px] font-semibold text-white sm:text-[14px]">{title}</h3>}
            {subtitle && <p className="mt-1 truncate text-[11.5px] text-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? 'p-4 sm:p-5' : undefined}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------- badge */

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'red' | 'green' | 'gold' | 'blue' | 'violet';
  className?: string;
}) {
  const tones = {
    neutral: 'border-white/[0.08] bg-white/[0.04] text-[#b9c0cc]',
    red: 'border-[#e10600]/40 bg-[#e10600]/12 text-[#ff8b82]',
    green: 'border-[#47d16c]/35 bg-[#47d16c]/10 text-[#86e79e]',
    gold: 'border-[#ffcc4d]/35 bg-[#ffcc4d]/10 text-[#ffdc8a]',
    blue: 'border-[#3d8bff]/35 bg-[#3d8bff]/10 text-[#8dbcff]',
    violet: 'border-[#b06bff]/35 bg-[#b06bff]/10 text-[#d3aaff]',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------- modal */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dismissable?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissable) onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => ref.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, dismissable, onClose]);

  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/72 backdrop-blur-[3px]"
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(4px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => dismissable && onClose()}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            className={cx(
              'glass relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl outline-none sm:max-h-[86dvh] sm:rounded-xl',
              widths[size],
            )}
            initial={{ opacity: 0, y: 34, scale: 0.97, rotateX: 5 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 20, scale: 0.985, rotateX: 3 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.85 }}
            style={{ transformPerspective: 1200, transformOrigin: '50% 100%' }}
          >
            {(title || dismissable) && (
              <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.07] px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="text-[15px] font-semibold text-white">{title}</div>
                {dismissable && (
                  <button
                    onClick={onClose}
                    className="focus-ring -mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-white/10 hover:text-white"
                    aria-label="Fermer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </header>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
            {footer && (
              <div className="shrink-0 border-t border-white/[0.06] bg-white/[0.02] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pb-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------------- toast */

type ToastTone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

const ToastCtx = createContext<{ push: (t: Omit<ToastItem, 'id'>) => void }>({ push: () => undefined });

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = useCallback((toast: Omit<ToastItem, 'id'>) => {
    counter.current += 1;
    const id = counter.current;
    setItems((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4600);
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[95] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              role="status"
              onClick={() => dismiss(t.id)}
              initial={{ opacity: 0, x: 28, scale: 0.96, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 16, scale: 0.97, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
              transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.7 }}
              className={cx(
                'glass pointer-events-auto relative flex w-full max-w-sm cursor-pointer items-start gap-3 overflow-hidden rounded-lg px-4 py-3 pr-8 shadow-2xl',
                t.tone === 'error' && 'border-[#e10600]/40',
                t.tone === 'success' && 'border-[#47d16c]/35',
                t.tone === 'info' && 'border-[#3d8bff]/35',
              )}
            >
              <span
                className={cx(
                  'toast-rail',
                  t.tone === 'success' && 'text-[#47d16c]',
                  t.tone === 'error' && 'text-[#e10600]',
                  t.tone === 'info' && 'text-[#3d8bff]',
                )}
                aria-hidden
              />
              <span
                className={cx(
                  'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                  t.tone === 'success' && 'bg-[#47d16c]/15 text-[#68e28b]',
                  t.tone === 'error' && 'bg-[#e10600]/15 text-[#ff8b82]',
                  t.tone === 'info' && 'bg-white/10 text-white',
                )}
              >
                {t.tone === 'success' ? <Check className="h-3.5 w-3.5" /> : t.tone === 'error' ? <AlertTriangle className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-white">{t.title}</p>
                {t.description && <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{t.description}</p>}
              </div>
              <X className="absolute right-2.5 top-2.5 h-3 w-3 text-white/25" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-white/[0.06]">
                <motion.div
                  className={cx(
                    'h-full origin-left',
                    t.tone === 'success' ? 'bg-[#47d16c]/70' : t.tone === 'error' ? 'bg-[#e10600]/80' : 'bg-white/40',
                  )}
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 4.6, ease: 'linear' }}
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* -------------------------------------------------------------- empty state */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {icon && (
        <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-[#8b93a1]">
          <span className="pointer-events-none absolute inset-0 rounded-lg bg-racing/10 blur-md" aria-hidden />
          <span className="relative animate-float">{icon}</span>
        </div>
      )}
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ inputs */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#7f8795]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[#6d7583]">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'h-11 w-full touch-manipulation rounded-lg border border-white/[0.08] bg-[#080a0e] px-3 text-[13px] text-white outline-none transition placeholder:text-[#5f6774] hover:border-white/15 focus:border-racing/50 focus:bg-[#0a0d12] focus:ring-2 focus:ring-racing/15 sm:h-10';

export const selectClass = cx(inputClass, 'select-chevron cursor-pointer appearance-none pr-8');

/* --------------------------------------------------------------- segmented */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cx('inline-flex max-w-full touch-manipulation overflow-x-auto rounded-lg border border-white/[0.07] bg-black/20 p-0.5', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            'focus-ring relative min-h-11 shrink-0 rounded-[7px] px-3 py-2 text-[11.5px] font-medium transition sm:min-h-0 sm:py-1.5',
            value === option.value ? 'text-white' : 'text-[#8b93a1] hover:text-white',
          )}
        >
          {value === option.value && (
            <motion.span
              layoutId={`segmented-${id}`}
              className="absolute inset-0 rounded-[7px] bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative z-10">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- progress */

export function ProgressBar({ value, className, tone = 'red' }: { value: number; className?: string; tone?: 'red' | 'gold' | 'silver' }) {
  const reduce = useReducedMotion();
  const tones = {
    red: 'from-[#e10600] to-[#ff5a3d]',
    gold: 'from-[#c99b2b] to-[#ffe089]',
    silver: 'from-[#6f7885] to-[#d6dce6]',
  };
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <motion.div
        className={cx('h-full rounded-full bg-gradient-to-r', tones[tone])}
        initial={reduce ? false : { width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- switch */

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'focus-ring relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300',
        checked
          ? 'border-racing/60 bg-gradient-to-r from-[#e10600] to-[#ff5a3d]'
          : 'border-white/12 bg-white/[0.06] hover:border-white/25',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white transition-all duration-300 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)]',
          checked ? 'left-[22px] shadow-[0_0_10px_rgba(255,255,255,0.45)]' : 'left-0.5',
        )}
        style={{ height: 18, width: 18 }}
      />
    </button>
  );
}
