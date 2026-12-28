import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/api/client.js', () => ({ default: { get: vi.fn() } }));
import client from '../src/api/client.js';
import { downloadClassPdf, downloadMyResultPdf, downloadStudentCsv } from '../src/api/downloads.js';

let clicked;
beforeEach(() => {
  vi.clearAllMocks();
  clicked = null;
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
  HTMLAnchorElement.prototype.click = function click() { clicked = this.download; };
});

describe('file downloads', () => {
  it('requests a blob and saves it under the name the server gave', async () => {
    client.get.mockResolvedValue({ data: new Blob(['x']), headers: { 'content-disposition': 'attachment; filename="class-summary-mid-term-1-cse.pdf"' } });
    await downloadClassPdf({ examId: '1', departmentId: '2' });
    expect(client.get).toHaveBeenCalledWith('/reports/class/pdf', { params: { examId: '1', departmentId: '2' }, responseType: 'blob' });
    expect(clicked).toBe('class-summary-mid-term-1-cse.pdf');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });

  it('falls back to a default name when the header is missing', async () => {
    client.get.mockResolvedValue({ data: new Blob(['x']), headers: {} });
    await downloadStudentCsv(3, 1);
    expect(client.get).toHaveBeenCalledWith('/reports/student/3/csv', { params: { examId: 1 }, responseType: 'blob' });
    expect(clicked).toBe('result.csv');
  });

  it('uses the student portal route for a student', async () => {
    client.get.mockResolvedValue({ data: new Blob(['x']), headers: {} });
    await downloadMyResultPdf(7);
    expect(client.get.mock.calls[0][0]).toBe('/me/results/7/pdf');
  });

  it('turns a blob error body back into the server message', async () => {
    const body = new Blob([JSON.stringify({ success: false, message: 'Result not found' })]);
    client.get.mockRejectedValue({ response: { status: 404, data: body } });
    await expect(downloadMyResultPdf(9)).rejects.toMatchObject({ response: { data: { message: 'Result not found' } } });
    expect(clicked).toBeNull();
  });
});
