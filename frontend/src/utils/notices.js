export const NOTICE_CATEGORIES = [
  { value: 'general', label: 'General', variant: 'neutral' },
  { value: 'result', label: 'Result', variant: 'success' },
  { value: 'exam', label: 'Exam', variant: 'info' },
  { value: 'schedule', label: 'Schedule', variant: 'warning' },
  { value: 'urgent', label: 'Urgent', variant: 'danger' },
];

export const categoryInfo = (value) =>
  NOTICE_CATEGORIES.find((category) => category.value === value) ?? NOTICE_CATEGORIES[0];
