import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createDepartment,
  deleteDepartment,
  listDepartments,
  updateDepartment,
} from '../../api/departments.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const schema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters'),
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(10, 'Code can be at most 10 characters')
    .regex(/^[A-Za-z0-9]+$/, 'Code can contain only letters and numbers'),
});

function DepartmentModal({ open, department, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', code: '' } });

  useEffect(() => {
    if (open) {
      setServerError('');
      reset({ name: department?.name ?? '', code: department?.code ?? '' });
    }
  }, [open, department, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      if (department) await updateDepartment(department.id, values);
      else await createDepartment(values);
      toast.success(department ? 'Department updated' : 'Department added');
      onSaved();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        apiErrors.forEach(({ field, message }) => {
          if (field === 'name' || field === 'code') setError(field, { message });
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
      title={department ? 'Edit department' : 'Add department'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="department-form" loading={isSubmitting}>
            {department ? 'Save changes' : 'Add department'}
          </Button>
        </>
      }
    >
      <form id="department-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="Department name" placeholder="e.g. Computer Science and Engineering" error={errors.name?.message} {...register('name')} />
        <Input label="Code" placeholder="e.g. CSE" error={errors.code?.message} {...register('code')} />
      </form>
    </Modal>
  );
}

export default function Departments() {
  const navigate = useNavigate();
  const toast = useToast();

  const [departments, setDepartments] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, department: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setError('');
    listDepartments()
      .then(setDepartments)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteDepartment(deleteTarget.id);
      toast.success(`${deleteTarget.name} was deleted`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <button
        type="button"
        onClick={() => navigate('/admin/students')}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to students
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Departments</h1>
          <p className="mt-1 text-sm text-muted">Departments that students and subjects belong to.</p>
        </div>
        <Button onClick={() => setModal({ open: true, department: null })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add department
        </Button>
      </div>

      <div className="mt-6">
        {error && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={load}>
              Try again
            </Button>
          </div>
        )}

        {!error && !departments && (
          <div className="space-y-3" aria-label="Loading departments">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!error && departments && departments.length === 0 && (
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Add a department before adding students."
          />
        )}

        {!error && departments && departments.length > 0 && (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {departments.map((department) => (
              <li key={department.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{department.name}</p>
                  <p className="text-sm text-muted">{department.code}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">
                    {department.studentCount} {department.studentCount === 1 ? 'student' : 'students'}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, department })}
                    className="rounded-md p-2 text-muted hover:bg-slate-100 hover:text-primary"
                    aria-label={`Edit ${department.name}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(department)}
                    className="rounded-md p-2 text-muted hover:bg-danger-light hover:text-danger"
                    aria-label={`Delete ${department.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DepartmentModal
        open={modal.open}
        department={modal.department}
        onClose={() => setModal({ open: false, department: null })}
        onSaved={() => {
          setModal({ open: false, department: null });
          load();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete department"
        message={deleteTarget ? `Delete ${deleteTarget.name}? Departments that have students cannot be deleted.` : ''}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
