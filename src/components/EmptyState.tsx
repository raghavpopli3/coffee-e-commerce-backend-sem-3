import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[rgba(246,238,230,0.2)] bg-[#231916]/60 px-6 py-14 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[rgba(246,238,230,0.16)] bg-[#1b1412] text-[#d4844a]">
          {icon}
        </div>
      )}
      <h3
        className="text-2xl font-medium text-[#f6eee6]"
        style={{ fontFamily: 'var(--serif)' }}
      >
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-[#c2b3a6]">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center rounded-full bg-[#d4844a] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d]"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex cursor-pointer items-center rounded-full bg-[#d4844a] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
