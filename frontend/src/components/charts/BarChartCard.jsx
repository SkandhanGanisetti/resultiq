import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { tooltipStyle } from './tooltipStyle.js';

// series: [{ dataKey, name, color }]
export default function BarChartCard({ title, subtitle, data, xKey, series, height = 260, yMax }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      <div className="mt-4" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: 'var(--chart-text)' }} tickLine={false} axisLine={false} />
            <YAxis
              tick={{ fontSize: 12, fill: 'var(--chart-text)' }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              domain={[0, yMax ?? 'auto']}
            />
            <Tooltip cursor={{ fill: 'var(--chart-cursor)' }} contentStyle={tooltipStyle} labelStyle={{ color: 'var(--color-ink)' }} />
            {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: 'var(--chart-text)' }} />}
            {series.map((item) => (
              <Bar key={item.dataKey} dataKey={item.dataKey} name={item.name} fill={item.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
