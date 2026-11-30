export default function StatCard({ label, value, icon: Icon, tone = "blue", helper }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}>{Icon && <Icon aria-hidden="true" />}</div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value ?? "—"}</strong>
        {helper && <small>{helper}</small>}
      </div>
    </article>
  );
}
