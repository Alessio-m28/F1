import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Info, X } from 'lucide-react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------ button */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export type ButtonSize = 'sm' | 'md' | 'lg';

export function btnClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', full = false): string {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 focus-ring disabled:cursor-not-allowed disabled:opacity-40 select-none';
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-[12px]',
    md: 'h-10 px-4 text-[13px]',
    lg: 'h-12 px-6 text-sm',
  };
  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-racing text-white shadow-[0_8px_28px_-10px_rgba(225,6,0,0.9)] hover:bg-[#ff1a10] hover:shadow-[0_12px_34px_-10px_rgba(225,6,0,1)] active:scale-[0.985]',
    secondary:
      'bg-white/[0.055] text-white border border-white/10 hover:bg-white/[0.09] hover:border-white/20 active:scale-[0.985]',
    ghost: 'text-[#c3c9d6] hover:text-white hover:bg-white/[0.06]',
    danger:
      'bg-[#3a0f10] text-[#ff8f86] border border-[#7a1a1a] hover:bg-[#4b1214] hover:text-[#ffb4ad]',
    gold: 'bg-gradient-to-b from-[#ffd977] to-[#e0a92e] text-[#241a00] font-semibold hover:from-[#ffe38f] hover:to-[#eab43c] shadow-[0_10px_30px_-12px_rgba(255,204,77,0.8)]',
  };
  return cx(base, sizes[size], variants[variant], full && 'w-full');
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', full, className, ...props }: ButtonProps) {
  return <button {...props} className={cx(btnClass(variant, size, full), className)} />;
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
    <section className={cx('glass rounded-xl overflow-hidden', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h3 className="truncate text-[13px] font-semibold tracking-wide text-white sm:text-sm">{title}</h3>}
            {subtitle && <p className="mt-0.5 truncate text-[11px] text-muted">{subtitle}</p>}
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
    neutral: 'border-white/10 bg-white/[0.05] text-[#c3c9d6]',
    red: 'border-[#e10600]/40 bg-[#e10600]/12 text-[#ff8b82]',
    green: 'border-[#47d16c]/35 bg-[#47d16c]/10 text-[#86e79e]',
    gold: 'border-[#ffcc4d]/35 bg-[#ffcc4d]/10 text-[#ffdc8a]',
    blue: 'border-[#3d8bff]/35 bg-[#3d8bff]/10 text-[#8dbcff]',
    violet: 'border-[#b06bff]/35 bg-[#b06bff]/10 text-[#d3aaff]',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]',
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
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => dismissable && onClose()}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            className={cx(
              'glass relative z-10 w-full overflow-hidden rounded-t-2xl outline-none sm:rounded-2xl',
              widths[size],
            )}
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-racing to-transparent" />
            {(title || dismissable) && (
              <header className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
                <div className="text-[15px] font-semibold text-white">{title}</div>
                {dismissable && (
                  <button
                    onClick={onClose}
                    className="focus-ring -mr-1 rounded-md p-1 text-muted transition hover:bg-white/10 hover:text-white"
                    aria-label="Fermer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </header>
            )}
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="border-t border-white/[0.07] bg-black/20 px-5 py-3">{footer}</div>}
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

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[95] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24 }}
              className={cx(
                'glass pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg px-4 py-3 shadow-2xl',
                t.tone === 'error' && 'border-[#e10600]/40',
                t.tone === 'success' && 'border-[#47d16c]/35',
              )}
            >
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
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#8b93a1]">
          {icon}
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
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[#6d7583]">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'h-10 w-full rounded-lg border border-white/10 bg-black/35 px-3 text-[13px] text-white outline-none transition placeholder:text-[#626a78] focus:border-racing/60 focus:bg-black/50';

export const selectClass = cx(inputClass, 'appearance-none pr-8 cursor-pointer');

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
  return (
    <div className={cx('inline-flex rounded-lg border border-white/[0.08] bg-black/30 p-0.5', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            'focus-ring rounded-[7px] px-3 py-1.5 text-[11.5px] font-medium transition',
            value === option.value ? 'bg-white/[0.1] text-white shadow-sm' : 'text-[#8b93a1] hover:text-white',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- progress */

export function ProgressBar({ value, className, tone = 'red' }: { value: number; className?: string; tone?: 'red' | 'gold' | 'silver' }) {
  const tones = {
    red: 'from-[#e10600] to-[#ff5a3d]',
    gold: 'from-[#c99b2b] to-[#ffe089]',
    silver: 'from-[#6f7885] to-[#d6dce6]',
  };
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div
        className={cx('h-full rounded-full bg-gradient-to-r transition-[width] duration-500', tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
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
        'focus-ring relative h-6 w-11 shrink-0 rounded-full border transition-colors',
        checked ? 'border-racing/60 bg-racing/80' : 'border-white/12 bg-white/[0.06]',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
        style={{ height: 18, width: 18 }}
      />
    </button>
  );
}
