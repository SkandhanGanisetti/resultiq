import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/api/notices.js', () => ({
  getMyNotices: vi.fn(),
  getUnreadCount: vi.fn(),
  markNoticesRead: vi.fn(),
}));
vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => ({ user: { fullName: 'Ananya Reddy', role: 'student' }, logout: vi.fn() }),
}));
vi.mock('../src/hooks/useTheme.js', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
}));

import { getMyNotices, getUnreadCount, markNoticesRead } from '../src/api/notices.js';
import StudentLayout from '../src/components/layout/StudentLayout.jsx';
import NoticeBoard from '../src/pages/student/NoticeBoard.jsx';

const notice = (id, overrides = {}) => ({
  id,
  title: `Notice ${id}`,
  message: 'Some message here.',
  category: 'general',
  isPinned: false,
  expiresOn: null,
  isExpired: false,
  isNew: false,
  createdAt: '2026-12-30T08:15:00.000Z',
  updatedAt: '2026-12-30T08:15:00.000Z',
  ...overrides,
});

function renderPanel(path = '/student/results') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/student" element={<StudentLayout />}>
          <Route path="results" element={<p>results page</p>} />
          <Route path="notices" element={<NoticeBoard />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

// The nav is rendered twice (sidebar and phone tab bar), so badges appear twice.
const badges = (text) => screen.queryAllByLabelText(`${text} unread`);

describe('unread notice badge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    markNoticesRead.mockResolvedValue();
  });

  it('shows the unread count next to Notices', async () => {
    getUnreadCount.mockResolvedValue(2);
    renderPanel();
    await waitFor(() => expect(badges('2').length).toBeGreaterThan(0));
  });

  it('shows nothing when there is nothing unread', async () => {
    getUnreadCount.mockResolvedValue(0);
    renderPanel();
    await waitFor(() => expect(getUnreadCount).toHaveBeenCalled());
    expect(screen.queryAllByLabelText(/unread$/)).toHaveLength(0);
  });

  it('caps big numbers at 9+', async () => {
    getUnreadCount.mockResolvedValue(14);
    renderPanel();
    await waitFor(() => expect(badges('14').length).toBeGreaterThan(0));
    expect(screen.getAllByText('9+').length).toBeGreaterThan(0);
  });

  it('clears the count once the notice board is opened', async () => {
    getUnreadCount.mockResolvedValue(2);
    getMyNotices.mockResolvedValue([notice(2, { isNew: true }), notice(1, { isNew: true })]);
    renderPanel('/student/results');
    await waitFor(() => expect(badges('2').length).toBeGreaterThan(0));

    await userEvent.click(screen.getAllByRole('link', { name: /notices/i })[0]);

    expect(await screen.findByText('Notice 2')).toBeInTheDocument();
    await waitFor(() => expect(markNoticesRead).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryAllByLabelText(/unread$/)).toHaveLength(0));
  });

  it('keeps the New tags on screen after the count clears', async () => {
    getUnreadCount.mockResolvedValue(1);
    getMyNotices.mockResolvedValue([notice(2, { isNew: true }), notice(1)]);
    renderPanel('/student/notices');
    expect(await screen.findByText('Notice 2')).toBeInTheDocument();
    await waitFor(() => expect(markNoticesRead).toHaveBeenCalled());
    expect(screen.getAllByText('New')).toHaveLength(1);
  });

  it('does not tag old notices as new', async () => {
    getUnreadCount.mockResolvedValue(0);
    getMyNotices.mockResolvedValue([notice(1), notice(2)]);
    renderPanel('/student/notices');
    expect(await screen.findByText('Notice 1')).toBeInTheDocument();
    expect(screen.queryByText('New')).not.toBeInTheDocument();
  });

  it('survives a failed count request without breaking the panel', async () => {
    getUnreadCount.mockRejectedValue(new Error('offline'));
    renderPanel();
    expect(await screen.findByText('results page')).toBeInTheDocument();
    expect(screen.queryAllByLabelText(/unread$/)).toHaveLength(0);
  });

  it('does not bring the count back when an older count request finishes late', async () => {
    let finishCount;
    getUnreadCount.mockImplementation(() => new Promise((resolve) => { finishCount = resolve; }));
    getMyNotices.mockResolvedValue([notice(1, { isNew: true })]);
    renderPanel('/student/notices');
    expect(await screen.findByText('Notice 1')).toBeInTheDocument();
    await waitFor(() => expect(markNoticesRead).toHaveBeenCalled());

    finishCount(2);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryAllByLabelText(/unread$/)).toHaveLength(0);
  });
});
