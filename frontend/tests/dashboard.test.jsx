import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/api/dashboard.js', () => ({ getDashboard: vi.fn() }));
vi.mock('../src/hooks/useAuth.js', () => ({ useAuth: () => ({ user: { fullName: 'System Administrator' } }) }));

import { getDashboard } from '../src/api/dashboard.js';
import Dashboard from '../src/pages/admin/Dashboard.jsx';

const counts = { students: 9, departments: 5, subjects: 5, exams: 2, publishedExams: 1, draftExams: 1 };
const exam = { id: 1, name: 'Mid Term 1', academicYear: '2026-27', semester: 5, examDate: '2026-10-15', status: 'published' };
const focus = {
  exam,
  summary: { students: 9, complete: 8, passed: 6, failed: 2, passRate: 75, average: 69.97, marksEntered: 43, marksExpected: 45 },
  gradeDistribution: [{ grade: 'A+', count: 1 }, { grade: 'A', count: 2 }],
  subjects: [{ code: 'CS501', name: 'Data Structures', average: 73.25, passRate: 100 }],
  departments: [{ code: 'CSE', name: 'Computer Science and Engineering', students: 8, average: 69.97, passRate: 75 }],
  topStudents: [{ studentId: 4, rank: 1, enrollmentNo: '22B81A0504', fullName: 'Priya Sharma', department: 'CSE', percentage: 93.2, grade: 'A+' }],
};
const full = {
  counts,
  examsWithMarks: [exam, { ...exam, id: 2, name: 'End Term' }],
  recentExams: [{ ...exam, id: 2, name: 'End Term', status: 'draft', subjectCount: 1, studentCount: 0 }, { ...exam, subjectCount: 5, studentCount: 9 }],
  focus,
};

const open = () => render(<MemoryRouter><Dashboard /></MemoryRouter>);

beforeEach(() => vi.clearAllMocks());

describe('admin dashboard', () => {
  it('shows the counts and the results of the latest exam', async () => {
    getDashboard.mockResolvedValue(full);
    open();
    expect(await screen.findByText('Active students')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('1 published · 1 draft')).toBeInTheDocument();
    expect(within(screen.getAllByText('Pass rate')[0].parentElement).getByText('75.00%')).toBeInTheDocument();
    expect(screen.getByText('6 passed · 2 failed')).toBeInTheDocument();
    expect(screen.getByText(/welcome back, system administrator/i)).toBeInTheDocument();
    expect(getDashboard).toHaveBeenCalledWith('');
  });

  it('shows marks progress and warns about missing marks', async () => {
    getDashboard.mockResolvedValue(full);
    open();
    expect(await screen.findByText('43 of 45 (96%)')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '96');
    expect(screen.getByText(/1 of 9 students still have missing marks/)).toBeInTheDocument();
  });

  it('links top students to their result report', async () => {
    getDashboard.mockResolvedValue(full);
    open();
    const link = await screen.findByRole('link', { name: /priya sharma/i });
    expect(link).toHaveAttribute('href', '/admin/reports/student/4?examId=1');
  });

  it('lists recent exams with their status', async () => {
    getDashboard.mockResolvedValue(full);
    open();
    const recent = (await screen.findByText('Recent exams')).closest('section');
    expect(within(recent).getByText('End Term')).toBeInTheDocument();
    expect(within(recent).getByText('Draft')).toBeInTheDocument();
    expect(within(recent).getByText('Published')).toBeInTheDocument();
  });

  it('reloads for another exam when one is chosen', async () => {
    getDashboard.mockResolvedValue(full);
    open();
    await userEvent.selectOptions(await screen.findByLabelText('Exam'), '2');
    expect(getDashboard).toHaveBeenLastCalledWith('2');
  });

  it('hides the exam picker when only one exam has marks', async () => {
    getDashboard.mockResolvedValue({ ...full, examsWithMarks: [exam] });
    open();
    await screen.findByText('Grade distribution');
    expect(screen.queryByLabelText('Exam')).not.toBeInTheDocument();
  });

  it('guides a new user when there are no exams', async () => {
    getDashboard.mockResolvedValue({ counts: { ...counts, exams: 0, publishedExams: 0, draftExams: 0 }, examsWithMarks: [], recentExams: [], focus: null });
    open();
    expect(await screen.findByText('No exams yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create exam/i })).toBeInTheDocument();
  });

  it('says when exams exist but no marks are entered', async () => {
    getDashboard.mockResolvedValue({ ...full, examsWithMarks: [], focus: null });
    open();
    expect(await screen.findByText('No marks entered yet')).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    getDashboard.mockRejectedValueOnce({ request: {} }).mockResolvedValue(full);
    open();
    expect(await screen.findByText(/cannot reach the server/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Active students')).toBeInTheDocument();
  });
});
