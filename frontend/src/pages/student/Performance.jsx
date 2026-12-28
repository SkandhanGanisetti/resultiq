import { TrendingUp } from 'lucide-react';
import { useMyResults } from '../../hooks/useMyResults.js';
import { formatPercent } from '../../utils/formatters.js';
import BarChartCard from '../../components/charts/BarChartCard.jsx';
import LineChartCard from '../../components/charts/LineChartCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import StatCard from '../../components/ui/StatCard.jsx';

const percentOf = (marks, max) => Math.round((marks * 100) / max);

export default function Performance() {
  const { overview, examId, setExamId, detail, error, detailLoading, retry } = useMyResults();

  const completeExams = (overview?.exams ?? []).filter((item) => item.result.complete);
  const trend = completeExams.map((item) => ({ exam: item.exam.name, percentage: item.result.percentage }));

  // Subjects the student actually sat, as a percentage of the maximum.
  const attended = (detail?.result.subjects ?? []).filter((subject) => subject.entered && !subject.isAbsent);
  const withPercent = attended.map((subject) => ({ ...subject, percent: percentOf(subject.marksObtained, subject.maxMarks) }));
  const strongest = withPercent.length ? withPercent.reduce((a, b) => (b.percent > a.percent ? b : a)) : null;
  const weakest = withPercent.length ? withPercent.reduce((a, b) => (b.percent < a.percent ? b : a)) : null;

  const chartData = (detail?.result.subjects ?? []).map((subject) => {
    const average = detail.classComparison.subjectAverages[subject.examSubjectId];
    return {
      subject: subject.code,
      you: subject.entered && !subject.isAbsent ? percentOf(subject.marksObtained, subject.maxMarks) : 0,
      classAverage: average === undefined ? 0 : percentOf(average, subject.maxMarks),
    };
  });

  const percentage = detail?.result.percentage;
  const classAverage = detail?.classComparison.classAverage;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold">Performance</h1>
      <p className="mt-1 text-sm text-muted">See how you are doing in each subject and across your exams.</p>

      {error && (
        <div className="mt-4 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!error && !overview && (
        <div className="mt-6 space-y-4" aria-label="Loading performance">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {overview && overview.exams.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon={TrendingUp}
            title="Nothing to show yet"
            description="Your performance charts appear once your results are published."
          />
        </div>
      )}

      {overview && overview.exams.length > 0 && (
        <div className="mt-6 space-y-6">
          <div className="max-w-sm">
            <Select label="Exam" value={examId} onChange={(event) => setExamId(event.target.value)}>
              {overview.exams.map(({ exam }) => (
                <option key={exam.id} value={exam.id}>
                  {exam.name} ({exam.academicYear})
                </option>
              ))}
            </Select>
          </div>

          {detailLoading && !detail && <Skeleton className="h-64 w-full" />}

          {detail && (
            <div className={`space-y-6 ${detailLoading ? 'opacity-60 transition-opacity' : ''}`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard
                  label="Your percentage"
                  value={formatPercent(percentage)}
                  hint={
                    percentage !== null && classAverage !== null
                      ? `${Math.abs(percentage - classAverage).toFixed(2)}% ${percentage >= classAverage ? 'above' : 'below'} the class average of ${formatPercent(classAverage)}`
                      : 'Available when all marks are entered'
                  }
                />
                <StatCard label="Strongest subject" value={strongest ? strongest.name : '—'} hint={strongest ? `${strongest.percent}% of the maximum` : undefined} />
                <StatCard label="Needs attention" value={weakest ? weakest.name : '—'} hint={weakest ? `${weakest.percent}% of the maximum` : undefined} />
              </div>

              <BarChartCard
                title="Your marks compared with the class average"
                subtitle="Each subject as a percentage of its maximum marks"
                data={chartData}
                xKey="subject"
                series={[
                  { dataKey: 'you', name: 'You', color: 'var(--chart-1)' },
                  { dataKey: 'classAverage', name: 'Class average', color: 'var(--chart-3)' },
                ]}
                yMax={100}
              />
            </div>
          )}

          {trend.length > 0 && (
            <LineChartCard
              title="Progress across exams"
              subtitle="Your percentage in each exam with complete results"
              data={trend}
              xKey="exam"
              dataKey="percentage"
              name="Percentage"
            />
          )}
        </div>
      )}
    </div>
  );
}
