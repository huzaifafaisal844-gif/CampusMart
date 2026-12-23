export default function Loading() {
  return <div className="stack" aria-busy="true" aria-label="Loading dashboard"><div className="sk" style={{ height: 40, width: 240 }} /><div className="stat-row">{[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 80 }} />)}</div><div className="sk" style={{ height: 220 }} /></div>;
}
