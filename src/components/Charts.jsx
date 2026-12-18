import { EmptyState } from './States';

const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'];

export const ChartCard = ({ title, empty, children }) => (
  <section className="card card-body chart">
    <h3 className="card-title">{title}</h3>
    {empty ? <EmptyState message="No data yet" /> : children}
  </section>
);

/** Vertical bars with the value above each bar and the name below. */
function Columns({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="columns">
      {items.map((i) => (
        <li key={i.name} title={`${i.name}: ${i.value}`}>
          <span className="column-value">{i.value}</span>
          <span className="column-track">
            <span className="column-bar" style={{ height: `${(i.value / max) * 100}%`, background: i.color ?? SERIES[0] }} />
          </span>
          <span className="column-name">{i.name}</span>
        </li>
      ))}
    </ul>
  );
}

export const CategoryChart = ({ title, data, colors }) => (
  <ChartCard title={title} empty={data.every((d) => !d.value)}>
    <Columns items={data.map((d, i) => ({ ...d, color: colors?.[i] }))} />
  </ChartCard>
);

/** The most recent 14 days that have activity. */
export const TrendChart = ({ title, data }) => (
  <ChartCard title={title} empty={data.length === 0}>
    <Columns items={data.slice(-14).map((d) => ({ name: d.date.slice(5), value: d.count }))} />
  </ChartCard>
);

/** One horizontal bar per row, split into series, with a legend and the total. */
export function StackedChart({ title, data, keys }) {
  const total = (row) => keys.reduce((n, k) => n + row[k.key], 0);
  const max = Math.max(1, ...data.map(total));
  return (
    <ChartCard title={title} empty={data.length === 0}>
      <ul className="stacked">
        {data.map((row) => (
          <li key={row.name}>
            <span className="stacked-name">{row.name}</span>
            <span className="stacked-track">
              {keys.map((k, i) => row[k.key] > 0 && (
                <span key={k.key} style={{ width: `${(row[k.key] / max) * 100}%`, background: SERIES[i] }} title={`${k.name}: ${row[k.key]}`} />
              ))}
            </span>
            <span className="bold">{total(row)}</span>
          </li>
        ))}
      </ul>
      <div className="legend">
        {keys.map((k, i) => <span key={k.key}><i style={{ background: SERIES[i] }} />{k.name}</span>)}
      </div>
    </ChartCard>
  );
}
