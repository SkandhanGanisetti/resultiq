import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, FilePenLine, Upload, Users } from 'lucide-react';
import { getMarksSheet, saveMarks } from '../../api/marks.js';
import { listExams } from '../../api/exams.js';
import { listDepartments } from '../../api/departments.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { semesterLabel, yearLabel } from '../../utils/formatters.js';
import { cellError, cellKey, sheetToValues } from '../../utils/marks.js';
import CsvImportModal from '../../components/marks/CsvImportModal.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

function MarksCell({ student, subject, value, onChange }) {
  const error = cellError(value, subject.maxMarks);
  const label = `${student.fullName} ${subject.code}`;

  return (
    <div>
      <input
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        aria-label={`${label} marks`}
        aria-invalid={Boolean(error)}
        disabled={value.absent}
        value={value.marks}
        onChange={(event) => onChange({ ...value, marks: event.target.value })}
        className={`w-24 rounded-lg border bg-surface px-2.5 py-2 text-sm focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-muted ${
          error ? 'border-danger focus:ring-danger/30' : 'border-line focus:border-primary focus:ring-primary/30'
        }`}
      />
      <div className="mt-1 flex items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            aria-label={`${label} absent`}
            checked={value.absent}
            onChange={(event) =>
              onChange({ marks: event.target.checked ? '' : value.marks, absent: event.target.checked })
            }
            className="h-3.5 w-3.5 accent-primary"
          />
          AB
        </label>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </div>
  );
}

export default function MarksEntry() {
  const navigate = useNavigate();
  const toast = useToast();

  const [exams, setExams] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [examId, setExamId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [year, setYear] = useState('');
  const [semester, setSemester] = useState('');

  const [sheet, setSheet] = useState(null);
  const [original, setOriginal] = useState({});
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveErrors, setSaveErrors] = useState([]);
  const [csvOpen, setCsvOpen] = useState(false);

  useEffect(() => {
    listExams({ page: 1, limit: 100 })
      .then((result) => setExams(result.items))
      .catch((err) => {
        setExams([]);
        toast.error(getErrorMessage(err));
      });
    listDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!examId || !departmentId) {
      setSheet(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    const params = { departmentId };
    if (year) params.year = year;
    if (semester) params.semester = semester;

    getMarksSheet(examId, params)
      .then((result) => {
        if (cancelled) return;
        const initial = sheetToValues(result);
        setSheet(result);
        setOriginal(initial);
        setValues(initial);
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
  }, [examId, departmentId, year, semester, reloadKey]);

  const changedKeys = useMemo(
    () =>
      Object.keys(values).filter((key) => {
        const before = original[key];
        return !before || before.marks !== values[key].marks || before.absent !== values[key].absent;
      }),
    [values, original]
  );

  const invalidCount = useMemo(() => {
    if (!sheet) return 0;
    let count = 0;
    sheet.students.forEach((student) => {
      sheet.subjects.forEach((subject) => {
        if (cellError(values[cellKey(student.id, subject.examSubjectId)], subject.maxMarks)) count += 1;
      });
    });
    return count;
  }, [sheet, values]);

  const dirty = changedKeys.length > 0;
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const onExamChange = (event) => {
    const nextId = event.target.value;
    setExamId(nextId);
    const exam = exams?.find((item) => String(item.id) === nextId);
    setSemester(exam ? String(exam.semester) : '');
  };

  const discard = () => {
    setValues(original);
    setSaveMessage('');
    setSaveErrors([]);
  };

  const save = async () => {
    setSaving(true);
    setSaveMessage('');
    setSaveErrors([]);

    const entries = changedKeys.map((key) => {
      const [studentId, examSubjectId] = key.split(':').map(Number);
      const value = values[key];
      if (value.absent) return { studentId, examSubjectId, marksObtained: null, isAbsent: true };
      if (value.marks === '') return { studentId, examSubjectId, marksObtained: null, isAbsent: false };
      return { studentId, examSubjectId, marksObtained: Number(value.marks), isAbsent: false };
    });

    try {
      await saveMarks(examId, entries);
      toast.success(`Saved ${entries.length} ${entries.length === 1 ? 'change' : 'changes'}`);
      reload();
    } catch (err) {
      setSaveMessage(getErrorMessage(err));
      const errors = err.response?.data?.errors;
      if (Array.isArray(errors)) setSaveErrors(errors);
    } finally {
      setSaving(false);
    }
  };

  const onImported = () => {
    setCsvOpen(false);
    reload();
  };

  const selectedExam = exams?.find((item) => String(item.id) === examId);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Marks entry</h1>
          <p className="mt-1 text-sm text-muted">Choose an exam and a class, then enter or update marks.</p>
        </div>
        <Button variant="secondary" onClick={() => setCsvOpen(true)} disabled={!sheet || dirty}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          Upload CSV
        </Button>
      </div>

      {/* Selectors */}
      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Exam"
          placeholder="Select exam"
          value={examId}
          onChange={onExamChange}
          disabled={dirty || !exams}
        >
          {(exams ?? []).map((exam) => (
            <option key={exam.id} value={exam.id}>
              {exam.name} ({exam.academicYear}, Sem {exam.semester})
            </option>
          ))}
        </Select>
        <Select
          label="Department"
          placeholder="Select department"
          value={departmentId}
          onChange={(event) => setDepartmentId(event.target.value)}
          disabled={dirty}
        >
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
        <Select label="Year" placeholder="All years" value={year} onChange={(event) => setYear(event.target.value)} disabled={dirty}>
          {YEARS.map((value) => (
            <option key={value} value={value}>
              {yearLabel(value)}
            </option>
          ))}
        </Select>
        <Select
          label="Semester"
          placeholder="All semesters"
          value={semester}
          onChange={(event) => setSemester(event.target.value)}
          disabled={dirty}
        >
          {SEMESTERS.map((value) => (
            <option key={value} value={value}>
              {semesterLabel(value)}
            </option>
          ))}
        </Select>
        {dirty && (
          <p className="text-xs text-muted sm:col-span-2 lg:col-span-4">
            Save or discard your changes before switching the exam or class.
          </p>
        )}
      </div>

      <div className="mt-4">
        {exams && exams.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title="No exams yet"
            description="Create an exam with its subjects before entering marks."
            action={<Button onClick={() => navigate('/admin/exams/new')}>Create exam</Button>}
          />
        )}

        {exams && exams.length > 0 && (!examId || !departmentId) && (
          <EmptyState
            icon={FilePenLine}
            title="Choose an exam and a department"
            description="The students of that class will appear here so you can enter their marks."
          />
        )}

        {loadError && (
          <div className="space-y-3">
            <Alert>{loadError}</Alert>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {!loadError && examId && departmentId && loading && !sheet && (
          <div className="space-y-3" aria-label="Loading marks sheet">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!loadError && sheet && sheet.students.length === 0 && (
          <EmptyState
            icon={Users}
            title="No students found"
            description="No active students match this department, year and semester."
          />
        )}

        {!loadError && sheet && sheet.students.length > 0 && (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span className="font-medium text-ink">{sheet.exam.name}</span>
              <span>
                {sheet.exam.academicYear} · {semesterLabel(sheet.exam.semester)} · {sheet.subjects.length} subjects ·{' '}
                {sheet.students.length} students
              </span>
              <Badge variant={sheet.exam.status === 'published' ? 'success' : 'warning'}>
                {sheet.exam.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
            </div>

            {saveMessage && (
              <div className="mb-3 space-y-2">
                <Alert>{saveMessage}</Alert>
                {saveErrors.length > 0 && (
                  <ul className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-danger/30 bg-danger-light p-3 text-xs text-danger">
                    {saveErrors.map((error, index) => (
                      <li key={`${error.field}-${index}`}>{error.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-line bg-surface">
              {(() => {
                const gridStyle = {
                  gridTemplateColumns: `minmax(14rem, 1.4fr) repeat(${sheet.subjects.length}, minmax(7rem, 1fr))`,
                };
                return (
                  <div className="min-w-0 md:min-w-max">
                    <div className="hidden bg-page text-xs uppercase tracking-wide text-muted md:grid" style={gridStyle}>
                      <div className="px-4 py-3 font-medium">Student</div>
                      {sheet.subjects.map((subject) => (
                        <div key={subject.examSubjectId} className="px-2 py-3 font-medium">
                          <p>{subject.code}</p>
                          <p className="font-normal normal-case">
                            max {subject.maxMarks} · pass {subject.passingMarks}
                          </p>
                        </div>
                      ))}
                    </div>

                    {sheet.students.map((student) => (
                      <div
                        key={student.id}
                        className="border-t border-line p-4 first:border-t-0 md:grid md:items-start md:px-0 md:py-2.5"
                        style={gridStyle}
                      >
                        <div className="md:px-4 md:py-1">
                          <p className="font-medium">{student.fullName}</p>
                          <p className="text-xs text-muted">{student.enrollmentNo}</p>
                        </div>
                        {sheet.subjects.map((subject) => (
                          <div
                            key={subject.examSubjectId}
                            className="mt-3 flex items-start justify-between gap-3 md:mt-0 md:block md:px-2"
                          >
                            <span className="pt-2 text-sm text-muted md:hidden">
                              {subject.code}
                              <span className="block text-xs">max {subject.maxMarks}</span>
                            </span>
                            <MarksCell
                              student={student}
                              subject={subject}
                              value={values[cellKey(student.id, subject.examSubjectId)]}
                              onChange={(next) =>
                                setValues((current) => ({
                                  ...current,
                                  [cellKey(student.id, subject.examSubjectId)]: next,
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {dirty && (
              <div className="sticky bottom-20 z-10 mt-4 flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between md:bottom-4">
                <p className="text-sm">
                  <span className="font-medium">{changedKeys.length}</span> unsaved{' '}
                  {changedKeys.length === 1 ? 'change' : 'changes'}
                  {invalidCount > 0 && (
                    <span className="text-danger"> · fix {invalidCount} invalid {invalidCount === 1 ? 'value' : 'values'} to save</span>
                  )}
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={discard} disabled={saving}>
                    Discard
                  </Button>
                  <Button onClick={save} loading={saving} disabled={invalidCount > 0}>
                    Save changes
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {sheet && selectedExam && (
        <CsvImportModal
          open={csvOpen}
          examId={examId}
          sheet={sheet}
          onClose={() => setCsvOpen(false)}
          onImported={onImported}
        />
      )}
    </div>
  );
}
