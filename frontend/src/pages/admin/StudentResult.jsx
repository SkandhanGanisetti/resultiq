import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileDown, FileSpreadsheet, TriangleAlert } from 'lucide-react';
import { downloadStudentCsv, downloadStudentPdf } from '../../api/downloads.js';
import { getStudentResult } from '../../api/results.js';
import { useDownload } from '../../hooks/useDownload.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDate, formatMarks, formatPercent, semesterLabel, yearLabel } from '../../utils/formatters.js';
import BarChartCard from '../../components/charts/BarChartCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { ResultBadge, SubjectStatusBadge } from '../../components/ui/ResultBadge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import StatCard from '../../components/ui/StatCard.jsx';

export default function StudentResult() {
  const { studentId } = useParams();
  const [searchParams] = useSearchParams();
  const examId = searchParams.get('examId');
  const navigate = useNavigate();
  const { busy, run } = useDownload();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!examId) {
      setError('No exam selected. Open this report from the class summary.');
      return undefined;
    }
    let cancelled = false;
    setError('');
    setData(null);
    getStudentResult(studentId, examId)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, examId, reloadKey]);

  const back = () => navigate('/admin/reports');

  return (
    <div className="max-w-4xl">
      <button
        type="button"
        onClick={back}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to reports
      </button>

      {error && (
        <div className="space-y-3">
          <Alert>{error}</Alert>
          {examId && (
            <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          )}
        </div>
      )}

      {!error && !data && (
        <div className="space-y-4" aria-label="Loading result">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      )}

      {!error && data && (
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold">{data.student.fullName}</h1>
                <p className="mt-1 text-sm text-muted">
                  {data.student.enrollmentNo} · {data.student.department.name} · {yearLabel(data.student.year)} ·{' '}
                  {semesterLabel(data.student.semester)}
                </p>
              </div>
              <Badge variant={data.exam.status === 'published' ? 'success' : 'warning'}>
                {data.exam.status === 'published' ? 'Published' : 'Draft'}
              </Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" loading={busy === 'pdf'} disabled={Boolean(busy)} onClick={() => run('pdf', () => downloadStudentPdf(studentId, examId))}>
                <FileDown className="h-4 w-4" aria-hidden="true" />
                Download PDF
              </Button>
              <Button variant="secondary" loading={busy === 'csv'} disabled={Boolean(busy)} onClick={() => run('csv', () => downloadStudentCsv(studentId, examId))}>
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </Button>
            </div>
            <p className="mt-3 border-t border-line pt-3 text-sm">
              <span className="font-medium">{data.exam.name}</span>
              <span className="text-muted">
                {' '}
                · {data.exam.academicYear} · {semesterLabel(data.exam.semester)} · {formatDate(data.exam.examDate)}
              </span>
            </p>
          </section>

          {!data.result.complete && (
            <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-light px-3.5 py-3 text-sm text-warning">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>Marks are not entered for every subject yet, so the percentage, grade and result are not final.</p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total marks" value={`${formatMarks(data.result.totalMarks)} / ${data.result.maxTotal}`} />
            <StatCard label="Percentage" value={formatPercent(data.result.percentage)} />
            <StatCard label="Grade" value={data.result.grade ?? '—'} />
            <StatCard label="Result">
              <ResultBadge result={data.result.result} />
            </StatCard>
            <StatCard
              label="Class rank"
              value={data.classComparison.rank ? `${data.classComparison.rank} of ${data.classComparison.classSize}` : '—'}
              hint={data.classComparison.classAverage !== null ? `Class average ${formatPercent(data.classComparison.classAverage)}` : undefined}
            />
          </div>

          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <h2 className="px-5 pt-4 text-base font-semibold">Subject-wise marks</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Subject</th>
                    <th className="px-4 py-3 font-medium">Marks</th>
                    <th className="px-4 py-3 font-medium">Maximum</th>
                    <th className="px-4 py-3 font-medium">Passing</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.result.subjects.map((subject) => (
                    <tr key={subject.examSubjectId}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{subject.code}</p>
                        <p className="text-xs text-muted">{subject.name}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">{subject.isAbsent ? 'AB' : formatMarks(subject.marksObtained)}</td>
                      <td className="px-4 py-3 text-muted">{subject.maxMarks}</td>
                      <td className="px-4 py-3 text-muted">{subject.passingMarks}</td>
                      <td className="px-4 py-3">
                        <SubjectStatusBadge status={subject.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <BarChartCard
            title="Marks compared with the class"
            subtitle="Marks as a percentage of the maximum, against the class average"
            data={data.result.subjects.map((subject) => {
              const average = data.classComparison.subjectAverages[subject.examSubjectId];
              return {
                subject: subject.code,
                student: subject.marksObtained === null ? 0 : Math.round((subject.marksObtained * 100) / subject.maxMarks),
                classAverage: average === undefined ? 0 : Math.round((average * 100) / subject.maxMarks),
              };
            })}
            xKey="subject"
            series={[
              { dataKey: 'student', name: data.student.fullName, color: 'var(--chart-1)' },
              { dataKey: 'classAverage', name: 'Class average', color: 'var(--chart-3)' },
            ]}
            yMax={100}
          />
        </div>
      )}
    </div>
  );
}
