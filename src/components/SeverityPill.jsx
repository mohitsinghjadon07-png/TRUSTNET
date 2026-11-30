export default function SeverityPill({ severity }) {
  return <span className={`severity severity-${String(severity).toLowerCase()}`}>{severity}</span>;
}
