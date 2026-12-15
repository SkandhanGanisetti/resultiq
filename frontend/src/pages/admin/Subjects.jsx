import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { createSubject, deleteSubject, listSubjects, updateSubject } from '../../api/subjects.js';
import { listDepartments } from '../../api/departments.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(20, 'Code can be at most 20 characters')
    .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, numbers and hyphens'),
  name: z.string().trim().min(2, 'Subject name must be at least 2 characters'),
  departmentId: z.string(),
});

function SubjectModal({ open, subject, departments, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { code: '', name: '', departmentId: '' } });

  useEffect(() => {
    if (open) {
      setServerError('');
      reset({
        code: subject?.code ?? '',
        name: subject?.name ?? '',
        departmentId: subject?.departmentId ? String(subject.departmentId) : '',
      });
    }
  }, [open, subject, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      code: values.code.trim(),
      name: values.name.trim(),
      departmentId: values.departmentId ? Number(values.departmentId) : undefined,
    };
    try {
      if (subject) await updateSubject(subject.id, payload);
      else await createSubject(payload);
      toast.success(subject ? 'Subject updated' : 'Subject added');
      onSaved();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        apiErrors.forEach(({ field, message }) => {
          if (['code', 'name', 'departmentId'].includes(field)) setError(field, { message });
        });
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={subject ? 'Edit subject' : 'Add subject'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="subject-form" loading={isSubmitting}>
            {subject ? 'Save changes' : 'Add subject'}
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="Subject code" placeholder="e.g. CS501" error={errors.code?.message} {...register('code')} />
        <Input label="Subject name" placeholder="e.g. Data Structures" error={errors.name?.message} {...register('name')} />
        <Select
          label="Department"
          placeholder="Common to all departments"
          error={errors.departmentId?.message}
          {...register('departmentId')}
        >
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
}

export default function Subjects() {
  const navigate = useNavigate();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const search = useDebounce(searchInput, 400);

  const [departments, setDepartments] = useState([]);
  const [subjects, setSubjects] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState({ open: false, subject: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    listDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError('');
    const params = {};
    if (search) params.search = search;
    if (departmentId) params.departmentId = departmentId;

    listSubjects(params)
      .then((result) => {
        if (!cancelled) setSubjects(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [search, departmentId, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const hasFilters = Boolean(searchInput || departmentId);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteSubject(deleteTarget.id);
      toast.success(`${deleteTarget.name} was deleted`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <button
        type="button"
        onClick={() => navigate('/admin/exams')}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to exams
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Subjects</h1>
          <p className="mt-1 text-sm text-muted">Subjects that can be added to examinations.</p>
        </div>
        <Button onClick={() => setModal({ open: true, subject: null })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add subject
        </Button>
      </div>

      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            aria-label="Search subjects"
            placeholder="Search by code or name"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="[&_input]:pl-9"
          />
        </div>
        <Select
          aria-label="Department"
          placeholder="All departments"
          value={departmentId}
          onChange={(event) => setDepartmentId(event.target.value)}
        >
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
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

        {!error && !subjects && (
          <div className="space-y-3" aria-label="Loading subjects">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!error && subjects && subjects.length === 0 && (
          <EmptyState
            icon={BookOpen}
            title={hasFilters ? 'No subjects match your filters' : 'No subjects yet'}
            description={hasFilters ? 'Try a different search.' : 'Add subjects before creating an exam.'}
          />
        )}

        {!error && subjects && subjects.length > 0 && (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {subjects.map((subject) => (
              <li key={subject.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{subject.name}</p>
                  <p className="text-sm text-muted">
                    {subject.code} · {subject.department ? subject.department.code : 'Common'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={subject.examCount > 0 ? 'info' : 'neutral'}>
                    {subject.examCount} {subject.examCount === 1 ? 'exam' : 'exams'}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, subject })}
                    className="rounded-md p-2 text-muted hover:bg-slate-100 hover:text-primary"
                    aria-label={`Edit ${subject.name}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(subject)}
                    className="rounded-md p-2 text-muted hover:bg-danger-light hover:text-danger"
                    aria-label={`Delete ${subject.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <SubjectModal
        open={modal.open}
        subject={modal.subject}
        departments={departments}
        onClose={() => setModal({ open: false, subject: null })}
        onSaved={() => {
          setModal({ open: false, subject: null });
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete subject"
        message={deleteTarget ? `Delete ${deleteTarget.name} (${deleteTarget.code})? Subjects used in an exam cannot be deleted.` : ''}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
