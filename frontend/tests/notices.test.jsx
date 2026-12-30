import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/api/notices.js', () => ({
  listNotices: vi.fn(),
  createNotice: vi.fn(),
  updateNotice: vi.fn(),
  deleteNotice: vi.fn(),
  getMyNotices: vi.fn(),
}));
vi.mock('../src/hooks/useToast.js', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));

import { createNotice, deleteNotice, getMyNotices, listNotices } from '../src/api/notices.js';
import Notices from '../src/pages/admin/Notices.jsx';
import NoticeBoard from '../src/pages/student/NoticeBoard.jsx';

const notice = (overrides = {}) => ({
  id: 1,
  title: 'Mid Term 1 result arrived',
  message: 'Open My Results to see it.',
  category: 'result',
  isPinned: false,
  expiresOn: null,
  isExpired: false,
  createdAt: '2026-12-30T08:15:00.000Z',
  updatedAt: '2026-12-30T08:15:00.000Z',
  ...overrides,
});

const pinned = notice({ id: 2, title: 'Exam postponed', message: 'Moved to Monday.', category: 'exam', isPinned: true });

describe('student notice board', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows each notice with its category, pin and posted date', async () => {
    getMyNotices.mockResolvedValue([pinned, notice()]);
    render(<NoticeBoard />);
    expect(await screen.findByText('Exam postponed')).toBeInTheDocument();
    expect(screen.getByText('Mid Term 1 result arrived')).toBeInTheDocument();
    expect(screen.getByText('Pinned')).toBeInTheDocument();
    expect(screen.getAllByText(/Posted 30 Dec 2026/)).toHaveLength(2);
  });

  it('says so when there are no notices', async () => {
    getMyNotices.mockResolvedValue([]);
    render(<NoticeBoard />);
    expect(await screen.findByText('No notices right now')).toBeInTheDocument();
  });

  it('shows when a notice stops being shown', async () => {
    getMyNotices.mockResolvedValue([notice({ expiresOn: '2027-01-15' })]);
    render(<NoticeBoard />);
    expect(await screen.findByText(/Shown until 15 Jan 2027/)).toBeInTheDocument();
  });

  it('filters by category', async () => {
    getMyNotices.mockResolvedValue([pinned, notice()]);
    render(<NoticeBoard />);
    await screen.findByText('Exam postponed');
    await userEvent.click(screen.getByRole('button', { name: 'Result' }));
    expect(screen.queryByText('Exam postponed')).not.toBeInTheDocument();
    expect(screen.getByText('Mid Term 1 result arrived')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Exam postponed')).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    getMyNotices.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce([notice()]);
    render(<NoticeBoard />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Mid Term 1 result arrived')).toBeInTheDocument();
  });
});

describe('admin notices page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists every notice, including expired ones', async () => {
    listNotices.mockResolvedValue([notice(), notice({ id: 3, title: 'Old notice', isExpired: true, expiresOn: '2026-12-01' })]);
    render(<Notices />);
    expect(await screen.findByText('Old notice')).toBeInTheDocument();
    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.getByText('Mid Term 1 result arrived')).toBeInTheDocument();
  });

  it('shows an empty state with a way to post the first notice', async () => {
    listNotices.mockResolvedValue([]);
    render(<Notices />);
    expect(await screen.findByText('No notices yet')).toBeInTheDocument();
  });

  it('checks the form before sending it', async () => {
    listNotices.mockResolvedValue([]);
    render(<Notices />);
    await screen.findByText('No notices yet');
    await userEvent.click(screen.getAllByRole('button', { name: 'Post notice' })[0]);
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Post notice' }));
    expect(await within(dialog).findByText('Title must be at least 3 characters')).toBeInTheDocument();
    expect(within(dialog).getByText('Message must be at least 5 characters')).toBeInTheDocument();
    expect(createNotice).not.toHaveBeenCalled();
  });

  it('posts a notice and reloads the list', async () => {
    listNotices.mockResolvedValueOnce([]).mockResolvedValueOnce([notice({ title: 'Exam postponed' })]);
    createNotice.mockResolvedValue(notice());
    render(<Notices />);
    await screen.findByText('No notices yet');
    await userEvent.click(screen.getAllByRole('button', { name: 'Post notice' })[0]);
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Title'), 'Exam postponed');
    await userEvent.selectOptions(within(dialog).getByLabelText('Category'), 'exam');
    await userEvent.type(within(dialog).getByLabelText('Message'), 'Moved to Monday at 10 AM.');
    await userEvent.click(within(dialog).getByLabelText(/Pin to the top/));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Post notice' }));
    await waitFor(() =>
      expect(createNotice).toHaveBeenCalledWith({
        title: 'Exam postponed',
        category: 'exam',
        message: 'Moved to Monday at 10 AM.',
        isPinned: true,
        expiresOn: undefined,
      })
    );
    expect(await screen.findByText('Exam postponed')).toBeInTheDocument();
  });

  it('asks before deleting and then removes the notice', async () => {
    listNotices.mockResolvedValueOnce([notice()]).mockResolvedValueOnce([]);
    deleteNotice.mockResolvedValue();
    render(<Notices />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Mid Term 1 result arrived' }));
    expect(deleteNotice).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleteNotice).toHaveBeenCalledWith(1));
    expect(await screen.findByText('No notices yet')).toBeInTheDocument();
  });

  it('filters by category', async () => {
    listNotices.mockResolvedValue([notice(), pinned]);
    render(<Notices />);
    await screen.findByText('Exam postponed');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'exam');
    expect(screen.queryByText('Mid Term 1 result arrived')).not.toBeInTheDocument();
    expect(screen.getByText('Exam postponed')).toBeInTheDocument();
  });
});
