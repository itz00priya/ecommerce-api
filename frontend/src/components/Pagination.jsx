import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page,
  totalCount,
  pageSize = 10,
  hasNext,
  hasPrevious,
  onPageChange,
  disabled = false,
}) {
  const totalPages = Math.max(1, Math.ceil((totalCount || 0) / pageSize));

  if (totalPages <= 1 && !hasNext && !hasPrevious) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
      <p className="text-sm text-slate-600">
        Page <span className="font-semibold text-slate-900">{page}</span> of{' '}
        <span className="font-semibold text-slate-900">{totalPages}</span>
        {typeof totalCount === 'number' && (
          <span className="ml-1 text-slate-400">({totalCount} total)</span>
        )}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasPrevious || page <= 1 || disabled}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <button
          type="button"
          disabled={!hasNext || page >= totalPages || disabled}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

