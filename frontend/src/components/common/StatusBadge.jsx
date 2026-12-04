import { cx } from '@/utils/cx';

const good = 'border-secondary/40 bg-secondary/10 text-[#145c3d]';
const wait = 'border-accent bg-accent/20 text-[#6d4600]';
const bad = 'border-danger/35 bg-danger/10 text-danger';
const quiet = 'border-line bg-tint text-muted';
const info = 'border-[#7d9bb8]/50 bg-[#e8f0f7] text-[#244a6b]';

const styles = {
  Verified: good, Approved: good, Published: good, Active: good, active: good, Present: good, Completed: good, Attended: good, Confirmed: good, Responded: good, sent: good, Valid: good, passed: good,
  'Pending Verification': wait, Pending: wait, Late: wait, Paused: wait, 'In Progress': wait, Submitted: wait, Scheduled: info, New: wait, 'Under Review': info, Assigned: info, logged: info, 'On Leave': wait, queued: wait, Pledged: wait,
  Rejected: bad, Cancelled: bad, Absent: bad, failed: bad, inactive: bad, Reversed: bad, 'Not valid': bad,
  Draft: quiet, Archived: quiet, Closed: quiet, Inactive: quiet, 'Not Marked': quiet, Excused: quiet, Exited: quiet,
};

export function StatusBadge({ status, children, className }) {
  const label = children ?? status;
  if (!label) return null;
  return <span className={cx('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', styles[status] ?? quiet, className)}>{label}</span>;
}

export function SampleBadge({ show = true, className }) {
  if (!show) return null;
  return <span className={cx('inline-flex items-center rounded-brand border border-dashed border-warn/60 bg-accent/15 px-2 py-0.5 text-xs font-semibold text-warn in-[.on-dark]:border-transparent in-[.on-dark]:bg-accent in-[.on-dark]:text-on-accent', className)}>Sample data</span>;
}
