import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { deleteStudent, listStudents } from '../../api/students.js';
import { listDepartments } from '../../api/departments.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { semesterLabel, yearLabel } from '../../utils/formatters.js';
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
const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function Students() {
  const navigate = useNavigate();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [year, setYear] = useState('');
  const [semester, setSemester] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounce(searchInput, 400);

  const [departments, setDepartments] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    listDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const params = { page, limit: PAGE_SIZE };
    if (search) params.search = search;
    if (departmentId) params.departmentId = departmentId;
    if (year) params.year = year;
    if (semester) params.semester = semester;

    listStudents(params)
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
  }, [search, departmentId, year, semester, page, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const hasFilters = Boolean(searchInput || departmentId || year || semester);

  const clearFilters = () => {
    setSearchInput('');
    setDepartmentId('');
    setYear('');
    setSemester('');
    setPage(1);
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget.id);
      toast.success(`${deleteTarget.fullName} was deleted`);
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
          <h1 className="text-2xl font-semibold">Students</h1>
          <p className="mt-1 text-sm text-muted">Add, search, edit and remove student records.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate('/admin/students/departments')}>
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Departments
          </Button>
          <Button onClick={() => navigate('/admin/students/new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add student
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            aria-label="Search students"
            placeholder="Search name, enrollment or email"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            className="[&_input]:pl-9"
          />
        </div>
        <Select aria-label="Department" placeholder="All departments" value={departmentId} onChange={changeFilter(setDepartmentId)}>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Year" placeholder="All years" value={year} onChange={changeFilter(setYear)}>
          {YEARS.map((value) => (
            <option key={value} value={value}>
              {yearLabel(value)}
            </option>
          ))}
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
          <div className="space-y-3" aria-label="Loading students">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-14 w-full" />
            ))}
          </div>
        )}

        {!error && data && items.length === 0 && (
          <EmptyState
            icon={Users}
            title={hasFilters ? 'No students match your filters' : 'No students yet'}
            description={
              hasFilters
                ? 'Try a different search or clear the filters.'
                : 'Add your first student to get started.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => navigate('/admin/students/new')}>Add student</Button>
              )
            }
          />
        )}

        {!error && data && items.length > 0 && (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            {/* Table (tablet and desktop) */}
            <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Enrollment no.</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Year / Semester</th>
                    <th className="px-4 py-3 font-medium">Login</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium">{student.enrollmentNo}</td>
                      <td className="px-4 py-3">
                        <p>{student.fullName}</p>
                        {student.email && <p className="text-xs text-muted">{student.email}</p>}
                      </td>
                      <td className="px-4 py-3">{student.department.code}</td>
                      <td className="px-4 py-3 text-muted">
                        {yearLabel(student.year)} · Sem {student.semester}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={student.hasLogin ? 'success' : 'neutral'}>
                          {student.hasLogin ? 'Has login' : 'No login'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/students/${student.id}/edit`)}
                            className="rounded-md p-2 text-muted hover:bg-slate-100 hover:text-primary"
                            aria-label={`Edit ${student.fullName}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(student)}
                            className="rounded-md p-2 text-muted hover:bg-danger-light hover:text-danger"
                            aria-label={`Delete ${student.fullName}`}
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

            {/* Cards (phone) */}
            <ul className="space-y-3 md:hidden">
              {items.map((student) => (
                <li key={student.id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{student.fullName}</p>
                      <p className="text-sm text-muted">{student.enrollmentNo}</p>
                    </div>
                    <Badge variant={student.hasLogin ? 'success' : 'neutral'}>
                      {student.hasLogin ? 'Has login' : 'No login'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {student.department.code} · {yearLabel(student.year)} · Sem {student.semester}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => navigate(`/admin/students/${student.id}/edit`)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(student)}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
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
        title="Delete student"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.fullName} (${deleteTarget.enrollmentNo})? This also removes their login account and cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
