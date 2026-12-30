const ordinals = { 1: '1st', 2: '2nd', 3: '3rd' };

export const yearLabel = (year) => `${ordinals[year] ?? `${year}th`} year`;
export const semesterLabel = (semester) => `Semester ${semester}`;

// '2026-10-15' -> '15 Oct 2026'
export const formatDate = (value) =>
  value
    ? new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

export const formatMarks = (value) => (value === null || value === undefined ? '—' : String(Number(value)));

export const formatPercent = (value) =>
  value === null || value === undefined ? '—' : `${Number(value).toFixed(2)}%`;

// '2026-12-30T08:15:00.000Z' -> '30 Dec 2026' (shown in the college's time zone)
export const formatPostedDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : '—';
