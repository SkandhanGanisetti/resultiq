import Badge from './Badge.jsx';

const RESULT_VARIANTS = { Pass: 'success', Fail: 'danger', Incomplete: 'warning' };

// Overall result: Pass, Fail or Incomplete
export function ResultBadge({ result }) {
  return <Badge variant={RESULT_VARIANTS[result] ?? 'neutral'}>{result}</Badge>;
}

const STATUS = {
  pass: { variant: 'success', label: 'Pass' },
  fail: { variant: 'danger', label: 'Fail' },
  absent: { variant: 'warning', label: 'Absent' },
  pending: { variant: 'neutral', label: 'Not entered' },
};

// Status of one subject
export function SubjectStatusBadge({ status }) {
  const { variant, label } = STATUS[status] ?? STATUS.pending;
  return <Badge variant={variant}>{label}</Badge>;
}
