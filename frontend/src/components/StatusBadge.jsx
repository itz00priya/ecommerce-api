const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  shipped: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  delivered: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export default function StatusBadge({ status }) {
  const normalized = (status || '').toLowerCase();
  const style = STATUS_STYLES[normalized] || 'bg-slate-100 text-slate-700 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${style}`}
    >
      {normalized || 'unknown'}
    </span>
  );
}

