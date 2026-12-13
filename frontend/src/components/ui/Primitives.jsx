import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { forwardRef, useEffect, useState } from 'react';

const BUTTON_VARIANTS = {
  primary: 'bg-[#6D4AFF] hover:bg-[#5B38F2] text-white shadow-sm',
  secondary: 'bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#111827] border border-[#E5E7EB]',
  softViolet: 'bg-[#F3F1FF] hover:bg-[#EAE5FF] text-[#6D4AFF] border border-[#6D4AFF]/20',
  dark: 'bg-[#111827] hover:bg-[#1F2937] text-white shadow-sm',
  outline: 'bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#E5E7EB]',
  danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
  ghost: 'bg-transparent hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#111827]'
};

const BUTTON_SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl'
};

export function buttonClasses({ variant = 'primary', size = 'md', className = '' } = {}) {
  return `inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary} ${BUTTON_SIZES[size] || BUTTON_SIZES.md} ${className}`;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled = false,
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-[#F8FAFC] text-[#64748B] border-[#E5E7EB]',
    primary: 'bg-[#6D4AFF]/10 text-[#6D4AFF] border-[#6D4AFF]/20',
    success: 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/20',
    warning: 'bg-[#F59E0B]/10 text-[#B45309] border-[#F59E0B]/25',
    error: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20'
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function statusBadgeTone(status) {
  switch (status) {
    case 'CONFIRMED':
    case 'PAID':
    case 'PUBLISHED':
    case 'ACTIVE':
    case 'APPROVED':
    case 'PROCESSED':
    case 'VALID':
    case 'CAPTURED':
      return 'success';
    case 'PENDING_PAYMENT':
    case 'PENDING':
    case 'REFUND_PENDING':
    case 'DRAFT':
      return 'warning';
    case 'CANCELLED':
    case 'PAYMENT_FAILED':
    case 'FAILED':
    case 'SUSPENDED':
    case 'REJECTED':
      return 'error';
    case 'REFUNDED':
    case 'USED':
      return 'primary';
    default:
      return 'neutral';
  }
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-white border border-[#E5E7EB] rounded-2xl shadow-soft ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = '#6D4AFF' }) {
  return (
    <Card className="p-5 flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">{label}</p>
        <p className="text-2xl font-bold text-[#111827]">{value}</p>
        {hint && <p className="text-xs text-[#64748B]">{hint}</p>}
      </div>
      {Icon && (
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${accent}14`, color: accent }}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Card>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-[#F1F5F9] rounded-xl ${className}`} />;
}

export function EventCardSkeletonGrid({ count = 3 }) {
  const cols =
    count === 4
      ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
  return (
    <div className={`grid ${cols} gap-6`}>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="overflow-hidden">
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="p-5 space-y-3">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-3.5 w-2/3" />
            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function EventDetailsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Skeleton className="h-4 w-64" />
      <Skeleton className="aspect-[21/9] max-h-[420px] w-full rounded-3xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <Skeleton className="h-10 w-3/4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
        <Card className="p-6 space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full" />
        </Card>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-24" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-2">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-8 w-24" />
        </div>
      ))}
    </Card>
  );
}

export function TicketPassSkeletonGrid({ count = 2 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="overflow-hidden">
          <Skeleton className="h-12 w-full rounded-none" />
          <div className="p-5 space-y-4">
            <Skeleton className="h-5 w-3/4" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="pt-4 border-t border-dashed border-[#E5E7EB] flex gap-2">
              <Skeleton className="h-9 w-28" />
              <Skeleton className="h-9 w-36" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, embedded = false }) {
  const inner = (
    <div
      className={`${
        embedded
          ? 'py-8 px-4 rounded-xl bg-[#F8FAFC]/70'
          : 'p-10 bg-[#F8FAFC]/60'
      } text-center flex flex-col items-center justify-center gap-3`}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center text-[#64748B] shadow-sm">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      {description && <p className="text-sm text-[#64748B] max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );

  if (embedded) return inner;
  return <Card className="overflow-hidden">{inner}</Card>;
}

export function SectionReveal({ children, className = '', delay = 0 }) {
  if (typeof IntersectionObserver === 'undefined') {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-elevated w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] shrink-0">
          <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex justify-end gap-3 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
      <p className="text-xs text-[#64748B]">
        Page <span className="font-medium text-[#111827]">{meta.page}</span> of{' '}
        <span className="font-medium text-[#111827]">{meta.totalPages}</span> ({meta.total} total)
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export const PasswordInput = forwardRef(function PasswordInput(
  {
    className = '',
    leftIcon: LeftIcon = null,
    id,
    showLabel = 'Show characters',
    hideLabel = 'Hide characters',
    ...props
  },
  ref
) {
  const [visible, setVisible] = useState(false);
  const inputProps = { ...props };
  delete inputProps.type;

  return (
    <div className="relative">
      {LeftIcon && (
        <LeftIcon
          aria-hidden="true"
          className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
      )}
      <input
        ref={ref}
        id={id}
        type={visible ? 'text' : 'password'}
        className={`w-full ${LeftIcon ? 'pl-9' : 'pl-3.5'} pr-10 py-2.5 text-sm border border-[#E5E7EB] rounded-xl bg-white text-[#111827] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]/40 transition-colors ${className}`}
        {...inputProps}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/25 transition-colors"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
});
