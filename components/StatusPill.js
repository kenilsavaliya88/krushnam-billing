import { statusOf, isOverdue } from '@/lib/calc';

export default function StatusPill({ inv }) {
  const s = statusOf(inv);
  const label = s === 'paid' ? 'Paid' : s === 'partial' ? 'Partial' : 'Unpaid';
  return (
    <span>
      <span className={'pill ' + s}>{label}</span>
      {isOverdue(inv) && <span className="pill overdue">Overdue</span>}
    </span>
  );
}
