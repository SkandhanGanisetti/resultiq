import { FileDown, GraduationCap, TriangleAlert } from 'lucide-react';
import { downloadMyResultPdf } from '../../api/downloads.js';
import { useDownload } from '../../hooks/useDownload.js';
import { useMyResults } from '../../hooks/useMyResults.js';
import { formatDate, formatMarks, formatPercent, semesterLabel, yearLabel } from '../../utils/formatters.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { ResultBadge, SubjectStatusBadge } from '../../components/ui/ResultBadge.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import StatCard from '../../components/ui/StatCard.jsx';

export default function MyResults() {
  const { overview, examId, setExamId, detail, error, detailLoading, retry } = useMyResults();
  const { busy, run } = useDownload();

  const student = overview?.student;
  const result = detail?.result;

  return (
    <div className="max-w-4xl">
      {error && (
        <div className="mb-4 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!error && !overview && (
        <div className="space-y-4" aria-label="Loading results">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      )}

      {overview && (
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h1 className="text-2xl font-semibold">Hello, {student.fullName.split(' ')[0]}</h1>
            <p className="mt-1 text-sm text-muted">
              {student.enrollmentNo} · {student.department.name} · {yearLabel(student.year)} · {semesterLabel(student.semester)}
            </p>
          </section>

          {overview.exams.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Results are not published yet"
              description="When your results are published, they will appear here."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="w-full max-w-sm">
                  <Select label="Exam" value={examId} onChange={(event) => setExamId(event.target.value)}>
                    {overview.exams.map(({ exam }) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name} ({exam.academicYear})
                      </option>
                    ))}
                  </Select>
                </div>
                {result && (
                  <Button variant="secondary" loading={busy === 'pdf'} disabled={Boolean(busy)} onClick={() => run('pdf', () => downloadMyResultPdf(examId))}>
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    Download PDF
                  </Button>
                )}
              </div>

              {detailLoading && !detail && <Skeleton className="h-56 w-full" />}

              {result && (
                <div className={`space-y-6 ${detailLoading ? 'opacity-60 transition-opacity' : ''}`}>
                  <p className="text-sm text-muted">
                    {detail.exam.name} · {detail.exam.academicYear} · {semesterLabel(detail.exam.semester)} ·{' '}
                    {formatDate(detail.exam.examDate)}
                  </p>

                  {!result.complete && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-light px-3.5 py-3 text-sm text-warning">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>Some marks are not entered yet, so your final result is not available.</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <StatCard label="Total marks" value={`${formatMarks(result.totalMarks)} / ${result.maxTotal}`} />
                    <StatCard label="Percentage" value={formatPercent(result.percentage)} />
                    <StatCard label="Grade" value={result.grade ?? '—'} />
                    <StatCard label="Result">
                      <ResultBadge result={result.result} />
                    </StatCard>
                  </div>

                  <section className="overflow-hidden rounded-xl border border-line bg-surface">
                    <h2 className="px-5 pt-4 text-base font-semibold">Subject-wise marks</h2>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                          <tr>
                            <th className="px-4 py-3 font-medium">Subject</th>
                            <th className="px-4 py-3 font-medium">Marks</th>
                            <th className="hidden px-4 py-3 font-medium sm:table-cell">Passing</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {result.subjects.map((subject) => (
                            <tr key={subject.examSubjectId}>
                              <td className="px-4 py-3">
                                <p className="font-medium">{subject.name}</p>
                                <p className="text-xs text-muted">{subject.code}</p>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-medium">{subject.isAbsent ? 'AB' : formatMarks(subject.marksObtained)}</span>
                                <span className="text-muted"> / {subject.maxMarks}</span>
                              </td>
                              <td className="hidden px-4 py-3 text-muted sm:table-cell">{subject.passingMarks}</td>
                              <td className="px-4 py-3">
                                <SubjectStatusBadge status={subject.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
