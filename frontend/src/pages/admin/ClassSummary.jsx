import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartColumn, ClipboardList, FileDown, FileSpreadsheet, TriangleAlert } from 'lucide-react';
import { downloadClassCsv, downloadClassPdf } from '../../api/downloads.js';
import { getClassSummary } from '../../api/results.js';
import { listExams } from '../../api/exams.js';
import { listDepartments } from '../../api/departments.js';
import { useDownload } from '../../hooks/useDownload.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatMarks, formatPercent, semesterLabel, yearLabel } from '../../utils/formatters.js';
import BarChartCard from '../../components/charts/BarChartCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { ResultBadge } from '../../components/ui/ResultBadge.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import StatCard from '../../components/ui/StatCard.jsx';

const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function ClassSummary() {
  const navigate = useNavigate();
  const { busy, run } = useDownload();

  const [exams, setExams] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [examId, setExamId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [year, setYear] = useState('');
  const [semester, setSemester] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    listExams({ page: 1, limit: 100 })
      .then((result) => setExams(result.items))
      .catch(() => setExams([]));
    listDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    if (!examId || !departmentId) {
      setData(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    const params = { examId, departmentId };
    if (year) params.year = year;
    if (semester) params.semester = semester;

    getClassSummary(params)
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
  }, [examId, departmentId, year, semester, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const onExamChange = (event) => {
    const nextId = event.target.value;
    setExamId(nextId);
    const exam = exams?.find((item) => String(item.id) === nextId);
    setSemester(exam ? String(exam.semester) : '');
  };

  const openStudent = (studentId) => navigate(`/admin/reports/student/${studentId}?examId=${examId}`);

  const summary = data?.summary;

  const filters = () => {
    const params = { examId, departmentId };
    if (year) params.year = year;
    if (semester) params.semester = semester;
    return params;
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Reports</h1>
          <p className="mt-1 text-sm text-muted">Class-wise performance summary. Select a student to see the individual result.</p>
        </div>
        {data && summary.studentCount > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" loading={busy === 'pdf'} disabled={Boolean(busy)} onClick={() => run('pdf', () => downloadClassPdf(filters()))}>
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </Button>
            <Button variant="secondary" loading={busy === 'csv'} disabled={Boolean(busy)} onClick={() => run('csv', () => downloadClassCsv(filters()))}>
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select label="Exam" placeholder="Select exam" value={examId} onChange={onExamChange} disabled={!exams}>
          {(exams ?? []).map((exam) => (
            <option key={exam.id} value={exam.id}>
              {exam.name} ({exam.academicYear}, Sem {exam.semester})
            </option>
          ))}
        </Select>
        <Select label="Department" placeholder="Select department" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
        <Select label="Year" placeholder="All years" value={year} onChange={(event) => setYear(event.target.value)}>
          {YEARS.map((value) => (
            <option key={value} value={value}>
              {yearLabel(value)}
            </option>
          ))}
        </Select>
        <Select label="Semester" placeholder="All semesters" value={semester} onChange={(event) => setSemester(event.target.value)}>
          {SEMESTERS.map((value) => (
            <option key={value} value={value}>
              {semesterLabel(value)}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-4">
        {exams && exams.length === 0 && (
          <EmptyState icon={ClipboardList} title="No exams yet" description="Create an exam and enter marks to see reports." />
        )}

        {exams && exams.length > 0 && (!examId || !departmentId) && (
          <EmptyState
            icon={ChartColumn}
            title="Choose an exam and a department"
            description="The class summary, rankings and charts appear here."
          />
        )}

        {error && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {!error && examId && departmentId && loading && !data && (
          <div className="space-y-3" aria-label="Loading report">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[0, 1, 2, 3, 4].map((card) => (
                <Skeleton key={card} className="h-24 w-full" />
              ))}
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        )}

        {!error && data && summary.studentCount === 0 && (
          <EmptyState title="No students found" description="No active students match this department, year and semester." />
        )}

        {!error && data && summary.studentCount > 0 && (
          <div className={`space-y-6 ${loading ? 'opacity-60 transition-opacity' : ''}`}>
            {summary.incompleteCount > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-light px-3.5 py-3 text-sm text-warning">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    {summary.incompleteCount} {summary.incompleteCount === 1 ? 'student has' : 'students have'} incomplete marks
                  </p>
                  <p>
                    They are left out of the averages and rankings until every subject is entered:{' '}
                    {data.incomplete
                      .slice(0, 5)
                      .map((student) => `${student.fullName} (${student.entered}/${student.total})`)
                      .join(', ')}
                    {data.incomplete.length > 5 ? ` and ${data.incomplete.length - 5} more` : ''}.{' '}
                    <button type="button" onClick={() => navigate('/admin/marks')} className="font-medium underline">
                      Go to marks entry
                    </button>
                  </p>
                </div>
              </div>
            )}

            {summary.completeCount === 0 ? (
              <EmptyState title="No complete results yet" description="Enter marks for every subject to see the class summary." />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <StatCard label="Students" value={summary.completeCount} hint={`of ${summary.studentCount} in the class`} />
                  <StatCard label="Class average" value={formatPercent(summary.averagePercentage)} />
                  <StatCard label="Pass percentage" value={formatPercent(summary.passPercentage)} hint={`${summary.passCount} passed · ${summary.failCount} failed`} />
                  <StatCard label="Highest" value={formatPercent(summary.highest.percentage)} hint={summary.highest.fullName} />
                  <StatCard label="Lowest" value={formatPercent(summary.lowest.percentage)} hint={summary.lowest.fullName} />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <BarChartCard
                    title="Grade distribution"
                    subtitle="Number of students per grade"
                    data={data.gradeDistribution}
                    xKey="grade"
                    series={[{ dataKey: 'count', name: 'Students', color: 'var(--chart-1)' }]}
                  />
                  <BarChartCard
                    title="Subject-wise average"
                    subtitle="Average marks as a percentage of the maximum"
                    data={data.subjectStats.map((subject) => ({ subject: subject.code, average: subject.averagePercent ?? 0 }))}
                    xKey="subject"
                    series={[{ dataKey: 'average', name: 'Average %', color: 'var(--chart-2)' }]}
                    yMax={100}
                  />
                </div>

                <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                  <h2 className="text-base font-semibold">Toppers</h2>
                  <ol className="mt-3 grid gap-3 sm:grid-cols-3">
                    {data.toppers.map((topper) => (
                      <li key={topper.studentId} className="flex items-center gap-3 rounded-lg border border-line p-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
                          {topper.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{topper.fullName}</p>
                          <p className="text-xs text-muted">
                            {formatPercent(topper.percentage)} · {topper.grade}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="overflow-hidden rounded-xl border border-line bg-surface">
                  <h2 className="px-4 pt-4 text-base font-semibold sm:px-5">Subject statistics</h2>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                        <tr>
                          <th className="px-4 py-3 font-medium">Subject</th>
                          <th className="px-4 py-3 font-medium">Average</th>
                          <th className="px-4 py-3 font-medium">Highest</th>
                          <th className="px-4 py-3 font-medium">Lowest</th>
                          <th className="px-4 py-3 font-medium">Pass rate</th>
                          <th className="px-4 py-3 font-medium">Absent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {data.subjectStats.map((subject) => (
                          <tr key={subject.examSubjectId}>
                            <td className="px-4 py-3">
                              <p className="font-medium">{subject.code}</p>
                              <p className="text-xs text-muted">{subject.name} · max {subject.maxMarks}</p>
                            </td>
                            <td className="px-4 py-3">{formatMarks(subject.average)}</td>
                            <td className="px-4 py-3">{formatMarks(subject.highest)}</td>
                            <td className="px-4 py-3">{formatMarks(subject.lowest)}</td>
                            <td className="px-4 py-3">{formatPercent(subject.passRate)}</td>
                            <td className="px-4 py-3">{subject.absent}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section>
                  <h2 className="mb-3 text-base font-semibold">Ranking</h2>
                  <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-line bg-page text-xs uppercase tracking-wide text-muted">
                        <tr>
                          <th className="px-4 py-3 font-medium">Rank</th>
                          <th className="px-4 py-3 font-medium">Student</th>
                          <th className="px-4 py-3 font-medium">Total</th>
                          <th className="px-4 py-3 font-medium">Percentage</th>
                          <th className="px-4 py-3 font-medium">Grade</th>
                          <th className="px-4 py-3 font-medium">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {data.ranking.map((row) => (
                          <tr key={row.studentId} className="hover:bg-hover">
                            <td className="px-4 py-3 font-medium">{row.rank}</td>
                            <td className="px-4 py-3">
                              <button type="button" onClick={() => openStudent(row.studentId)} className="font-medium text-primary hover:underline">
                                {row.fullName}
                              </button>
                              <p className="text-xs text-muted">{row.enrollmentNo}</p>
                            </td>
                            <td className="px-4 py-3 text-muted">
                              {formatMarks(row.totalMarks)} / {row.maxTotal}
                            </td>
                            <td className="px-4 py-3">{formatPercent(row.percentage)}</td>
                            <td className="px-4 py-3">
                              <Badge variant="info">{row.grade}</Badge>
                            </td>
                            <td className="px-4 py-3">
                              <ResultBadge result={row.result} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="space-y-3 md:hidden">
                    {data.ranking.map((row) => (
                      <li key={row.studentId} className="rounded-xl border border-line bg-surface p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
                              {row.rank}
                            </span>
                            <div>
                              <button type="button" onClick={() => openStudent(row.studentId)} className="font-medium text-primary">
                                {row.fullName}
                              </button>
                              <p className="text-xs text-muted">{row.enrollmentNo}</p>
                            </div>
                          </div>
                          <ResultBadge result={row.result} />
                        </div>
                        <p className="mt-2 text-sm text-muted">
                          {formatMarks(row.totalMarks)} / {row.maxTotal} · {formatPercent(row.percentage)} · Grade {row.grade}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
