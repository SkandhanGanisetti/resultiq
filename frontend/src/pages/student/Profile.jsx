import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { changePassword } from '../../api/auth.js';
import { getMyProfile } from '../../api/me.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDate, semesterLabel, yearLabel } from '../../utils/formatters.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/[0-9]/, 'Password must contain a number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .superRefine((values, ctx) => {
    if (values.confirmPassword && values.newPassword !== values.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match' });
    }
    if (values.newPassword && values.currentPassword === values.newPassword) {
      ctx.addIssue({ code: 'custom', path: ['newPassword'], message: 'The new password must be different from the current one' });
    }
  });

const DEFAULTS = { currentPassword: '', newPassword: '', confirmPassword: '' };

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value || '—'}</dd>
    </div>
  );
}

export default function Profile() {
  const toast = useToast();
  const [student, setStudent] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  useEffect(() => {
    let cancelled = false;
    getMyProfile()
      .then((result) => {
        if (!cancelled) setStudent(result);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setServerError('');
    try {
      await changePassword({ currentPassword, newPassword });
      toast.success('Your password was changed');
      reset(DEFAULTS);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        let mapped = false;
        apiErrors.forEach(({ field, message }) => {
          if (field === 'currentPassword' || field === 'newPassword') {
            setError(field, { message });
            mapped = true;
          }
        });
        if (!mapped) setServerError(getErrorMessage(err));
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p className="mt-1 text-sm text-muted">Your student details and account security.</p>

      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-base font-semibold">Student details</h2>
        {loadError && <div className="mt-3"><Alert>{loadError}</Alert></div>}
        {!loadError && !student && (
          <div className="mt-4 space-y-3" aria-label="Loading profile">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {student && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <Detail label="Full name" value={student.fullName} />
            <Detail label="Enrollment number" value={student.enrollmentNo} />
            <Detail label="Department" value={student.department.name} />
            <Detail label="Year and semester" value={`${yearLabel(student.year)} · ${semesterLabel(student.semester)}`} />
            <Detail label="Email" value={student.email} />
            <Detail label="Phone" value={student.phone} />
            <Detail label="Date of birth" value={student.dateOfBirth ? formatDate(student.dateOfBirth) : ''} />
          </dl>
        )}
        <p className="mt-4 text-xs text-muted">To correct these details, please contact the examination office.</p>
      </section>

      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-base font-semibold">Change password</h2>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 max-w-sm space-y-4">
          {serverError && <Alert>{serverError}</Alert>}
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            helper="At least 8 characters, with a letter and a number"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" loading={isSubmitting}>
            Change password
          </Button>
        </form>
      </section>
    </div>
  );
}
