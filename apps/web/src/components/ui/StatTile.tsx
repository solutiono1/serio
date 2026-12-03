export function StatTile({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="stat">
      <div className="stat-value">
        {value}
        {unit ? <span className="receipt-unit" style={{ marginLeft: 8 }}>{unit}</span> : null}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
