import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { createExam, getExam, updateExam } from '../../api/exams.js';
import { listSubjects } from '../../api/subjects.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { semesterLabel } from '../../utils/formatters.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const EMPTY_ROW = { subjectId: '', maxMarks: '100', passingMarks: '40' };
const TOP_LEVEL_FIELDS = ['name', 'academicYear', 'semester', 'examDate', 'status'];

const DEFAULTS = {
  name: '',
  academicYear: '',
  semester: '',
  examDate: '',
  status: 'draft',
  subjects: [EMPTY_ROW],
};

const wholeNumber = (message) => z.string().regex(/^\d+$/, message);

const subjectRow = z
  .object({
    subjectId: z.string().min(1, 'Select a subject'),
    maxMarks: wholeNumber('Enter a whole number').refine((value) => Number(value) >= 1, 'Must be at least 1'),
    passingMarks: wholeNumber('Enter a whole number'),
  })
  .superRefine((row, ctx) => {
    if (/^\d+$/.test(row.maxMarks) && /^\d+$/.test(row.passingMarks) && Number(row.passingMarks) > Number(row.maxMarks)) {
      ctx.addIssue({ code: 'custom', path: ['passingMarks'], message: 'Cannot exceed maximum marks' });
    }
  });

const schema = z
  .object({
    name: z.string().trim().min(2, 'Exam name must be at least 2 characters'),
    academicYear: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, 'Use the format 2026-27')
      .refine((value) => (Number(value.slice(0, 4)) + 1) % 100 === Number(value.slice(5)), 'The second year must follow the first (for example 2026-27)'),
    semester: z.string().min(1, 'Select a semester'),
    examDate: z.string(),
    status: z.enum(['draft', 'published']),
    subjects: z.array(subjectRow).min(1, 'Add at least one subject'),
  })
  .superRefine((values, ctx) => {
    const seen = new Set();
    values.subjects.forEach((row, index) => {
      if (row.subjectId && seen.has(row.subjectId)) {
        ctx.addIssue({ code: 'custom', path: ['subjects', index, 'subjectId'], message: 'This subject is already added' });
      }
      seen.add(row.subjectId);
    });
  });

const toPayload = (values) => ({
  name: values.name.trim(),
  academicYear: values.academicYear.trim(),
  semester: Number(values.semester),
  examDate: values.examDate || undefined,
  status: values.status,
  subjects: values.subjects.map((row) => ({
    subjectId: Number(row.subjectId),
    maxMarks: Number(row.maxMarks),
    passingMarks: Number(row.passingMarks),
  })),
});

export default function ExamForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [subjects, setSubjects] = useState([]);
  const [hasMarks, setHasMarks] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const { fields, append, remove } = useFieldArray({ control, name: 'subjects' });

  const rows = watch('subjects');
  const totalMax = (rows ?? []).reduce((sum, row) => sum + (/^\d+$/.test(row?.maxMarks ?? '') ? Number(row.maxMarks) : 0), 0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    Promise.all([listSubjects(), isEdit ? getExam(id) : Promise.resolve(null)])
      .then(([subjectList, exam]) => {
        if (cancelled) return;
        setSubjects(subjectList);
        if (exam) {
          setHasMarks(exam.hasMarks);
          reset({
            name: exam.name,
            academicYear: exam.academicYear,
            semester: String(exam.semester),
            examDate: exam.examDate ?? '',
            status: exam.status,
            subjects: exam.subjects.map((row) => ({
              subjectId: String(row.subjectId),
              maxMarks: String(row.maxMarks),
              passingMarks: String(row.passingMarks),
            })),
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
      const payload = toPayload(values);
      if (isEdit) await updateExam(id, payload);
      else await createExam(payload);
      toast.success(isEdit ? 'Exam updated' : 'Exam created');
      navigate('/admin/exams');
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        let mapped = false;
        apiErrors.forEach(({ field, message }) => {
          if (TOP_LEVEL_FIELDS.includes(field) || field.startsWith('subjects')) {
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

  const backToList = () => navigate('/admin/exams');
  const subjectsError = errors.subjects?.message || errors.subjects?.root?.message;

  return (
    <div className="max-w-3xl">
      <button
        type="button"
        onClick={backToList}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to exams
      </button>

      <h1 className="text-2xl font-semibold">{isEdit ? 'Edit exam' : 'Create exam'}</h1>
      <p className="mt-1 text-sm text-muted">Set the exam details, then add its subjects with maximum and passing marks.</p>

      {loadError && (
        <div className="mt-6 space-y-3 rounded-xl border border-line bg-surface p-6">
          <Alert>{loadError}</Alert>
          <Button variant="secondary" onClick={backToList}>
            Back to exams
          </Button>
        </div>
      )}

      {!loadError && loading && (
        <div className="mt-6 space-y-4 rounded-xl border border-line bg-surface p-6" aria-label="Loading form">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-11 w-full" />
          ))}
        </div>
      )}

      {!loadError && !loading && (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-6">
          {serverError && <Alert>{serverError}</Alert>}

          {hasMarks && (
            <p className="rounded-lg border border-warning/30 bg-warning-light px-3.5 py-3 text-sm text-warning">
              Marks are already entered for this exam. You cannot remove a subject that has marks or lower its
              maximum marks below the marks entered.
            </p>
          )}

          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold">Exam details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Exam name"
                placeholder="e.g. Mid Term 1"
                error={errors.name?.message}
                className="sm:col-span-2"
                {...register('name')}
              />
              <Input
                label="Academic year"
                placeholder="2026-27"
                helper="Format: 2026-27"
                error={errors.academicYear?.message}
                {...register('academicYear')}
              />
              <Select label="Semester" placeholder="Select semester" error={errors.semester?.message} {...register('semester')}>
                {SEMESTERS.map((value) => (
                  <option key={value} value={value}>
                    {semesterLabel(value)}
                  </option>
                ))}
              </Select>
              <Input label="Exam date (optional)" type="date" error={errors.examDate?.message} {...register('examDate')} />
              <Select label="Status" error={errors.status?.message} {...register('status')}>
                <option value="draft">Draft (not visible to students)</option>
                <option value="published">Published</option>
              </Select>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Subjects and marks</h2>
              <p className="text-sm text-muted">Total maximum marks: {totalMax}</p>
            </div>

            <div className="mt-4 space-y-4">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg border border-line bg-page p-3 sm:grid-cols-[1fr_7rem_7rem_auto] sm:items-start"
                >
                  <Select
                    aria-label={`Subject ${index + 1}`}
                    placeholder="Select subject"
                    error={errors.subjects?.[index]?.subjectId?.message}
                    {...register(`subjects.${index}.subjectId`)}
                  >
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.code} · {subject.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label={`Maximum marks ${index + 1}`}
                    type="number"
                    min="1"
                    placeholder="Max marks"
                    error={errors.subjects?.[index]?.maxMarks?.message}
                    {...register(`subjects.${index}.maxMarks`)}
                  />
                  <Input
                    aria-label={`Passing marks ${index + 1}`}
                    type="number"
                    min="0"
                    placeholder="Pass marks"
                    error={errors.subjects?.[index]?.passingMarks?.message}
                    {...register(`subjects.${index}.passingMarks`)}
                  />
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="flex items-center justify-center gap-1.5 rounded-lg p-2.5 text-sm text-muted hover:bg-danger-light hover:text-danger disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
                    aria-label={`Remove subject ${index + 1}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span className="sm:hidden">Remove</span>
                  </button>
                </div>
              ))}
            </div>

            {subjectsError && <p className="mt-3 text-xs text-danger">{subjectsError}</p>}

            <Button variant="secondary" onClick={() => append({ ...EMPTY_ROW })} className="mt-4">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add subject
            </Button>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={backToList} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create exam'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
