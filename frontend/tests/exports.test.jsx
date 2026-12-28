import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../src/context/ToastContext.jsx';

vi.mock('../src/api/client.js', () => ({ default: { get: vi.fn() } }));
vi.mock('../src/api/downloads.js', () => ({
  downloadClassPdf: vi.fn(),
  downloadClassCsv: vi.fn(),
  downloadStudentPdf: vi.fn(),
  downloadStudentCsv: vi.fn(),
  downloadMyResultPdf: vi.fn(),
}));
vi.mock('../src/api/results.js', () => ({ getStudentResult: vi.fn(), getClassSummary: vi.fn() }));
vi.mock('../src/api/exams.js', () => ({ listExams: vi.fn() }));
vi.mock('../src/api/departments.js', () => ({ listDepartments: vi.fn() }));
vi.mock('../src/hooks/useMyResults.js', () => ({ useMyResults: vi.fn() }));

import client from '../src/api/client.js';
import * as downloads from '../src/api/downloads.js';
import { getClassSummary, getStudentResult } from '../src/api/results.js';
import { listExams } from '../src/api/exams.js';
import { listDepartments } from '../src/api/departments.js';
import { useMyResults } from '../src/hooks/useMyResults.js';
import ClassSummary from '../src/pages/admin/ClassSummary.jsx';
import StudentResult from '../src/pages/admin/StudentResult.jsx';
import MyResults from '../src/pages/student/MyResults.jsx';

const subject = { examSubjectId: 1, code: 'CS501', name: 'Data Structures', maxMarks: 100, passingMarks: 40, marksObtained: 45, isAbsent: false, entered: true, status: 'pass' };
const studentData = {
  student: { id: 3, fullName: 'Sai Kiran', enrollmentNo: '22B81A0503', department: { name: 'CSE' }, year: 3, semester: 5 },
  exam: { id: 1, name: 'Mid Term 1', academicYear: '2026-27', semester: 5, examDate: '2026-10-15', status: 'published' },
  result: { subjects: [subject], complete: true, totalMarks: 45, maxTotal: 100, percentage: 45, grade: 'D', result: 'Pass', subjectsFailed: 0 },
  classComparison: { classSize: 8, classAverage: 70, subjectAverages: { 1: 70 }, rank: 8 },
};
const classData = {
  exam: { id: 1, name: 'Mid Term 1' },
  summary: { studentCount: 2, completeCount: 2, incompleteCount: 0, passCount: 1, failCount: 1, passPercentage: 50, averagePercentage: 60, highest: { percentage: 90, fullName: 'A' }, lowest: { percentage: 30, fullName: 'B' } },
  gradeDistribution: [{ grade: 'A', count: 1 }],
  subjectStats: [],
  toppers: [],
  ranking: [],
  incomplete: [],
  subjects: [],
};

const wrap = (ui, path = '/') => render(<ToastProvider><MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter></ToastProvider>);

beforeEach(() => vi.clearAllMocks());

describe('student result report', () => {
  const open = () =>
    wrap(<Routes><Route path="/r/:studentId" element={<StudentResult />} /></Routes>, '/r/3?examId=1');

  beforeEach(() => getStudentResult.mockResolvedValue(studentData));

  it('downloads the PDF for this student and exam', async () => {
    downloads.downloadStudentPdf.mockResolvedValue();
    open();
    await userEvent.click(await screen.findByRole('button', { name: /download pdf/i }));
    expect(downloads.downloadStudentPdf).toHaveBeenCalledWith('3', '1');
  });

  it('downloads the CSV', async () => {
    downloads.downloadStudentCsv.mockResolvedValue();
    open();
    await userEvent.click(await screen.findByRole('button', { name: /export csv/i }));
    expect(downloads.downloadStudentCsv).toHaveBeenCalledWith('3', '1');
  });

  it('shows the server message when the download fails', async () => {
    downloads.downloadStudentPdf.mockRejectedValue({ response: { status: 404, data: { message: 'Student not found' } } });
    open();
    await userEvent.click(await screen.findByRole('button', { name: /download pdf/i }));
    expect(await screen.findByText('Student not found')).toBeInTheDocument();
  });

  it('disables both buttons while a download is running', async () => {
    let finish;
    downloads.downloadStudentPdf.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    open();
    await userEvent.click(await screen.findByRole('button', { name: /download pdf/i }));
    expect(screen.getByRole('button', { name: /download pdf/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.getByRole('button', { name: /export csv/i })).toBeEnabled());
  });
});

describe('class summary', () => {
  const open = () => wrap(<ClassSummary />);

  beforeEach(() => {
    listExams.mockResolvedValue({ items: [{ id: 1, name: 'Mid Term 1', academicYear: '2026-27', semester: 5 }] });
    listDepartments.mockResolvedValue([{ id: 2, name: 'CSE', code: 'CSE' }]);
    getClassSummary.mockResolvedValue(classData);
  });

  it('has no download buttons until a class is loaded', async () => {
    open();
    await screen.findByText(/choose an exam and a department/i);
    expect(screen.queryByRole('button', { name: /download pdf/i })).not.toBeInTheDocument();
  });

  it('sends the selected filters with the download', async () => {
    downloads.downloadClassPdf.mockResolvedValue();
    downloads.downloadClassCsv.mockResolvedValue();
    open();
    await userEvent.selectOptions(await screen.findByLabelText('Exam'), '1');
    await userEvent.selectOptions(screen.getByLabelText('Department'), '2');
    await userEvent.click(await screen.findByRole('button', { name: /download pdf/i }));
    expect(downloads.downloadClassPdf).toHaveBeenCalledWith({ examId: '1', departmentId: '2', semester: '5' });
    await userEvent.click(await screen.findByRole('button', { name: /export csv/i }));
    expect(downloads.downloadClassCsv).toHaveBeenCalledWith({ examId: '1', departmentId: '2', semester: '5' });
  });
});

describe('student portal', () => {
  const state = (extra = {}) => ({
    overview: { student: { fullName: 'Sai Kiran', enrollmentNo: '22B81A0503', department: { name: 'CSE' }, year: 3, semester: 5 }, exams: [{ exam: { id: 7, name: 'Mid Term 1', academicYear: '2026-27' } }] },
    examId: '7', setExamId: vi.fn(), detail: studentData, error: '', detailLoading: false, retry: vi.fn(), ...extra,
  });

  it('downloads the logged-in student\'s PDF for the selected exam', async () => {
    useMyResults.mockReturnValue(state());
    downloads.downloadMyResultPdf.mockResolvedValue();
    wrap(<MyResults />);
    await userEvent.click(screen.getByRole('button', { name: /download pdf/i }));
    expect(downloads.downloadMyResultPdf).toHaveBeenCalledWith('7');
  });

  it('offers no CSV and no download before results are published', () => {
    useMyResults.mockReturnValue(state({ detail: null, overview: { ...state().overview, exams: [] }, examId: '' }));
    wrap(<MyResults />);
    expect(screen.queryByRole('button', { name: /download pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /csv/i })).not.toBeInTheDocument();
  });
});
