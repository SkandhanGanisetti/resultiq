import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ClipboardList, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { deleteExam, listExams, setExamStatus } from '../../api/exams.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDate, semesterLabel } from '../../utils/formatters.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import Pagination from '../../components/tables/Pagination.jsx';

const PAGE_SIZE = 10;
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const StatusBadge = ({ status }) => (
  <Badge variant={status === 'published' ? 'success' : 'warning'}>
    {status === 'published' ? 'Published' : 'Draft'}
  </Badge>
);

export default function Exams() {
  const navigate = useNavigate();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [semester, setSemester] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounce(searchInput, 400);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const params = { page, limit: PAGE_SIZE };
    if (search) params.search = search;
    if (status) params.status = status;
    if (semester) params.semester = semester;

    listExams(params)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, status, semester, page, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const hasFilters = Boolean(searchInput || status || semester);

  const clearFilters = () => {
    setSearchInput('');
    setStatus('');
    setSemester('');
    setPage(1);
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const toggleStatus = async (exam) => {
    const next = exam.status === 'published' ? 'draft' : 'published';
    try {
      await setExamStatus(exam.id, next);
      toast.success(next === 'published' ? `${exam.name} is now published` : `${exam.name} moved back to draft`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteExam(deleteTarget.id);
      toast.success(`${deleteTarget.name} was deleted`);
      setDeleteTarget(null);
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Exams</h1>
          <p className="mt-1 text-sm text-muted">Create examinations with subjects, maximum marks and passing marks.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate('/admin/exams/subjects')}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Subjects
          </Button>
          <Button onClick={() => navigate('/admin/exams/new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create exam
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            aria-label="Search exams"
            placeholder="Search by exam name"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            className="[&_input]:pl-9"
          />
        </div>
        <Select aria-label="Status" placeholder="All statuses" value={status} onChange={changeFilter(setStatus)}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </Select>
        <Select aria-label="Semester" placeholder="All semesters" value={semester} onChange={changeFilter(setSemester)}>
          {SEMESTERS.map((value) => (
            <option key={value} value={value}>
              {semesterLabel(value)}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-4">
        {error && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {!error && loading && !data && (
          <div className="space-y-3" aria-label="Loading exams">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-14 w-full" />
            ))}
          </div>
        )}

        {!error && data && items.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title={hasFilters ? 'No exams match your filters' : 'No exams yet'}
            description={hasFilters ? 'Try a different search or clear the filters.' : 'Create your first exam to start entering marks.'}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => navigate('/admin/exams/new')}>Create exam</Button>
              )
            }
          />
        )}

        {!error && data && items.length > 0 && (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Exam</th>
                    <th className="px-4 py-3 font-medium">Semester</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Subjects</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((exam) => (
                    <tr key={exam.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium">{exam.name}</p>
                        <p className="text-xs text-muted">{exam.academicYear}</p>
                      </td>
                      <td className="px-4 py-3 text-muted">{semesterLabel(exam.semester)}</td>
                      <td className="px-4 py-3 text-muted">{formatDate(exam.examDate)}</td>
                      <td className="px-4 py-3 text-muted">
                        {exam.subjectCount} · {exam.totalMaxMarks} marks
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={exam.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => toggleStatus(exam)}
                            className="rounded-md px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary-light"
                          >
                            {exam.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/exams/${exam.id}/edit`)}
                            className="rounded-md p-2 text-muted hover:bg-slate-100 hover:text-primary"
                            aria-label={`Edit ${exam.name}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(exam)}
                            className="rounded-md p-2 text-muted hover:bg-danger-light hover:text-danger"
                            aria-label={`Delete ${exam.name}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {items.map((exam) => (
                <li key={exam.id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{exam.name}</p>
                      <p className="text-sm text-muted">
                        {exam.academicYear} · {semesterLabel(exam.semester)}
                      </p>
                    </div>
                    <StatusBadge status={exam.status} />
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {formatDate(exam.examDate)} · {exam.subjectCount} subjects · {exam.totalMaxMarks} marks
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Button variant="secondary" onClick={() => toggleStatus(exam)} className="px-2">
                      {exam.status === 'published' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button variant="secondary" onClick={() => navigate(`/admin/exams/${exam.id}/edit`)} className="px-2">
                      Edit
                    </Button>
                    <Button variant="secondary" onClick={() => setDeleteTarget(exam)} className="px-2">
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete exam"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.name} (${deleteTarget.academicYear})? Exams that have marks recorded cannot be deleted.`
            : ''
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
