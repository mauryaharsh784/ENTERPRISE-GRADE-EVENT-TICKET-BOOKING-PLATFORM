import { Loader2, X } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled = false,
  ...props
}) {
  const variants = {
    primary: 'bg-[#6D4AFF] hover:bg-[#5B38F2] text-white shadow-sm',
    secondary: 'bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#111827] border border-[#E5E7EB]',
    outline: 'bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#E5E7EB]',
    danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
    ghost: 'bg-transparent hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#111827]'
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl'
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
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

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card className="p-10 text-center flex flex-col items-center justify-center gap-3 bg-[#F8FAFC]/60">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center text-[#64748B] shadow-sm">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      {description && <p className="text-sm text-[#64748B] max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-card w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
          <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
        {footer && (
          <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex justify-end gap-3">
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
