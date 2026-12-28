import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, PenLine, Plus } from 'lucide-react';
import { getDashboard } from '../../api/dashboard.js';
import { useAuth } from '../../hooks/useAuth.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDate, formatPercent, semesterLabel } from '../../utils/formatters.js';
import BarChartCard from '../../components/charts/BarChartCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import StatCard from '../../components/ui/StatCard.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [examId, setExamId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    getDashboard(examId)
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
  }, [examId, reloadKey]);


  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">
        {user?.fullName ? `Welcome back, ${user.fullName}. ` : ''}Here is how your examinations are going.
      </p>

      {error && (
        <div className="mt-6 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </div>
      )}

      {!error && !data && (
        <div className="mt-6 space-y-4" aria-label="Loading dashboard">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <Skeleton key={card} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      )}

      {!error && data && (
        <div className={`mt-6 space-y-6 ${loading ? 'opacity-60 transition-opacity' : ''}`}>
          <Overview data={data} />

          {data.counts.exams === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No exams yet"
              description="Create your first exam, then enter marks to see results here."
              action={
                <Button onClick={() => navigate('/admin/exams/new')}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create exam
                </Button>
              }
            />
          ) : !data.focus ? (
            <EmptyState
              icon={PenLine}
              title="No marks entered yet"
              description="Results and charts appear once marks are entered for an exam."
              action={<Button onClick={() => navigate('/admin/marks')}>Go to marks entry</Button>}
            />
          ) : (
            <ExamSection data={data} examId={examId} onExamChange={setExamId} />
          )}

          {data.recentExams.length > 0 && <RecentExams exams={data.recentExams} />}
        </div>
      )}
    </div>
  );
}

function Overview({ data }) {
  const { counts, focus } = data;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label="Active students"
        value={counts.students}
        hint={`${counts.departments} ${counts.departments === 1 ? 'department' : 'departments'}`}
      />
      <StatCard
        label="Exams"
        value={counts.exams}
        hint={`${counts.publishedExams} published · ${counts.draftExams} draft`}
      />
      <StatCard
        label="Pass rate"
        value={formatPercent(focus?.summary.passRate)}
        hint={focus ? `${focus.summary.passed} passed · ${focus.summary.failed} failed` : 'No results yet'}
      />
      <StatCard
        label="Average score"
        value={formatPercent(focus?.summary.average)}
        hint={focus ? focus.exam.name : 'No results yet'}
      />
    </div>
  );
}

function ExamSection({ data, examId, onExamChange }) {
  const { focus, examsWithMarks } = data;
  const { summary } = focus;
  const progress = summary.marksExpected ? Math.round((summary.marksEntered * 100) / summary.marksExpected) : 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{focus.exam.name}</h2>
          <p className="text-sm text-muted">
            {focus.exam.academicYear} · {semesterLabel(focus.exam.semester)} · {formatDate(focus.exam.examDate)}
          </p>
        </div>
        {examsWithMarks.length > 1 && (
          <div className="w-full sm:w-64">
            <Select label="Exam" value={examId || String(focus.exam.id)} onChange={(event) => onExamChange(event.target.value)}>
              {examsWithMarks.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.name} ({exam.academicYear})
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="font-medium">Marks entered</p>
          <p className="text-muted">
            {summary.marksEntered} of {summary.marksExpected} ({progress}%)
          </p>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-soft"
          role="progressbar"
          aria-label="Marks entered"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
        {summary.complete < summary.students && (
          <p className="mt-2 text-xs text-muted">
            {summary.students - summary.complete} of {summary.students} students still have missing marks and are left
            out of the pass rate and average.{' '}
            <Link to="/admin/marks" className="font-medium text-primary hover:underline">
              Enter marks
            </Link>
          </p>
        )}
      </div>

      {summary.complete > 0 && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <BarChartCard
              title="Grade distribution"
              subtitle="Students per grade"
              data={focus.gradeDistribution}
              xKey="grade"
              series={[{ dataKey: 'count', name: 'Students', color: 'var(--chart-1)' }]}
            />
            <BarChartCard
              title="Subject averages"
              subtitle="Average marks as a percentage of the maximum"
              data={focus.subjects.map((subject) => ({ ...subject, average: subject.average ?? 0 }))}
              xKey="code"
              series={[{ dataKey: 'average', name: 'Average %', color: 'var(--chart-2)' }]}
              yMax={100}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <TopStudents students={focus.topStudents} examId={focus.exam.id} />
            <Departments departments={focus.departments} />
          </div>
        </>
      )}
    </section>
  );
}

function TopStudents({ students, examId }) {
  return (
    <section className="rounded-xl border border-line bg-surface">
      <h3 className="px-4 pt-4 text-base font-semibold sm:px-5">Top students</h3>
      <ol className="mt-2 divide-y divide-line">
        {students.map((student) => (
          <li key={student.studentId}>
            <Link
              to={`/admin/reports/student/${student.studentId}?examId=${examId}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-page sm:px-5"
            >
              <span className="w-6 text-sm font-semibold text-muted">{student.rank}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{student.fullName}</span>
                <span className="block text-xs text-muted">
                  {student.enrollmentNo} · {student.department}
                </span>
              </span>
              <span className="text-right text-sm">
                <span className="block font-medium">{formatPercent(student.percentage)}</span>
                <span className="block text-xs text-muted">Grade {student.grade}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Departments({ departments }) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <h3 className="px-4 pt-4 text-base font-semibold sm:px-5">By department</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="whitespace-nowrap border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium sm:px-5">Department</th>
              <th className="hidden px-4 py-2.5 text-right font-medium sm:table-cell">Students</th>
              <th className="px-4 py-2.5 text-right font-medium">Average</th>
              <th className="px-4 py-2.5 text-right font-medium sm:pr-5">Pass rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {departments.map((department) => (
              <tr key={department.code}>
                <td className="px-4 py-3 sm:px-5">
                  <span className="font-medium">{department.code}</span>
                  <span className="hidden text-muted xl:inline"> · {department.name}</span>
                </td>
                <td className="hidden px-4 py-3 text-right sm:table-cell">{department.students}</td>
                <td className="px-4 py-3 text-right">{formatPercent(department.average)}</td>
                <td className="px-4 py-3 text-right sm:pr-5">{formatPercent(department.passRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RecentExams({ exams }) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between px-4 pt-4 sm:px-5">
        <h2 className="text-base font-semibold">Recent exams</h2>
        <Link to="/admin/exams" className="text-sm font-medium text-primary hover:underline">
          View all
        </Link>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {exams.map((exam) => (
          <li key={exam.id}>
            <Link to={`/admin/exams/${exam.id}/edit`} className="flex items-center gap-3 px-4 py-3 hover:bg-page sm:px-5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{exam.name}</span>
                <span className="block text-xs text-muted">
                  {formatDate(exam.examDate)} · {exam.subjectCount} {exam.subjectCount === 1 ? 'subject' : 'subjects'} ·{' '}
                  {exam.studentCount} {exam.studentCount === 1 ? 'student' : 'students'} with marks
                </span>
              </span>
              <Badge variant={exam.status === 'published' ? 'success' : 'warning'}>
                {exam.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
