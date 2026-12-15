import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { createStudent, getStudent, updateStudent } from '../../api/students.js';
import { listDepartments } from '../../api/departments.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { semesterLabel, yearLabel } from '../../utils/formatters.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const DEFAULTS = {
  enrollmentNo: '',
  fullName: '',
  email: '',
  phone: '',
  departmentId: '',
  year: '',
  semester: '',
  dateOfBirth: '',
  createLogin: false,
  password: '',
};

const schema = z
  .object({
    enrollmentNo: z
      .string()
      .trim()
      .min(5, 'Enrollment number must be at least 5 characters')
      .max(30, 'Enrollment number can be at most 30 characters')
      .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, numbers and hyphens'),
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]),
    phone: z.union([z.literal(''), z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10 to 15 digits')]),
    departmentId: z.string().min(1, 'Select a department'),
    year: z.string().min(1, 'Select a year'),
    semester: z.string().min(1, 'Select a semester'),
    dateOfBirth: z.string().refine((value) => !value || new Date(value) <= new Date(), 'Date of birth cannot be in the future'),
    createLogin: z.boolean(),
    password: z.string(),
  })
  .superRefine((values, ctx) => {
    if (!values.createLogin) return;
    if (!values.password) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password is required to create a login account' });
    } else if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) {
      ctx.addIssue({
        code: 'custom',
        path: ['password'],
        message: 'Password must be at least 8 characters with a letter and a number',
      });
    }
  });

const toPayload = (values, isEdit) => ({
  enrollmentNo: values.enrollmentNo.trim(),
  fullName: values.fullName.trim(),
  email: values.email.trim() || undefined,
  phone: values.phone.trim() || undefined,
  departmentId: Number(values.departmentId),
  year: Number(values.year),
  semester: Number(values.semester),
  dateOfBirth: values.dateOfBirth || undefined,
  ...(!isEdit && values.createLogin ? { createLogin: true, password: values.password } : {}),
});

export default function StudentForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const createLogin = watch('createLogin');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    Promise.all([listDepartments(), isEdit ? getStudent(id) : Promise.resolve(null)])
      .then(([departmentList, student]) => {
        if (cancelled) return;
        setDepartments(departmentList);
        if (student) {
          reset({
            ...DEFAULTS,
            enrollmentNo: student.enrollmentNo,
            fullName: student.fullName,
            email: student.email ?? '',
            phone: student.phone ?? '',
            departmentId: String(student.departmentId),
            year: String(student.year),
            semester: String(student.semester),
            dateOfBirth: student.dateOfBirth ?? '',
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEdit, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = toPayload(values, isEdit);
      if (isEdit) await updateStudent(id, payload);
      else await createStudent(payload);

      toast.success(isEdit ? 'Student updated' : 'Student added');
      navigate('/admin/students');
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        let mapped = false;
        apiErrors.forEach(({ field, message }) => {
          if (field in DEFAULTS) {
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

  const backToList = () => navigate('/admin/students');

  return (
    <div className="max-w-3xl">
      <button
        type="button"
        onClick={backToList}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to students
      </button>

      <h1 className="text-2xl font-semibold">{isEdit ? 'Edit student' : 'Add student'}</h1>
      <p className="mt-1 text-sm text-muted">
        {isEdit ? 'Update the student record.' : 'Enter the academic details of the new student.'}
      </p>

      <div className="mt-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
        {loadError && (
          <div className="space-y-3">
            <Alert>{loadError}</Alert>
            <Button variant="secondary" onClick={backToList}>
              Back to students
            </Button>
          </div>
        )}

        {!loadError && loading && (
          <div className="space-y-4" aria-label="Loading form">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-11 w-full" />
            ))}
          </div>
        )}

        {!loadError && !loading && (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {serverError && <Alert>{serverError}</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Enrollment number"
                placeholder="e.g. 22B81A0501"
                error={errors.enrollmentNo?.message}
                {...register('enrollmentNo')}
              />
              <Input label="Full name" placeholder="e.g. Ananya Reddy" error={errors.fullName?.message} {...register('fullName')} />
              <Input
                label="Email (optional)"
                type="email"
                placeholder="name@example.edu"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Phone (optional)"
                type="tel"
                placeholder="10 digit number"
                error={errors.phone?.message}
                {...register('phone')}
              />
              <Select
                label="Department"
                placeholder="Select department"
                error={errors.departmentId?.message}
                {...register('departmentId')}
              >
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Date of birth (optional)"
                type="date"
                error={errors.dateOfBirth?.message}
                {...register('dateOfBirth')}
              />
              <Select label="Year" placeholder="Select year" error={errors.year?.message} {...register('year')}>
                {YEARS.map((value) => (
                  <option key={value} value={value}>
                    {yearLabel(value)}
                  </option>
                ))}
              </Select>
              <Select
                label="Semester"
                placeholder="Select semester"
                error={errors.semester?.message}
                {...register('semester')}
              >
                {SEMESTERS.map((value) => (
                  <option key={value} value={value}>
                    {semesterLabel(value)}
                  </option>
                ))}
              </Select>
            </div>

            {!isEdit && (
              <div className="rounded-lg border border-line bg-page p-4">
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" {...register('createLogin')} />
                  <span>
                    <span className="font-medium">Create a login account for this student</span>
                    <span className="block text-muted">
                      The student signs in with their enrollment number and the password set here.
                    </span>
                  </span>
                </label>
                {createLogin && (
                  <Input
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters, with a letter and a number"
                    error={errors.password?.message}
                    className="mt-4"
                    {...register('password')}
                  />
                )}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={backToList} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {isEdit ? 'Save changes' : 'Add student'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
