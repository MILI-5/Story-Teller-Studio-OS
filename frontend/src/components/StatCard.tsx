interface Props {
  label: string
  value: string
  note: string
  trend?: string
}
export default function StatCard({ label, value, note, trend }: Props) {
  return (
    <article className="stat-card">
      <div className="stat-top"><span>{label}</span><span className="stat-dot" /></div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{trend && <strong>{trend} </strong>}{note}</div>
    </article>
  )
}
