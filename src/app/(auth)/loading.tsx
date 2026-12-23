export default function Loading() {
  return <div className="stack" aria-busy="true"><div className="sk" style={{ height: 44, width: "60%" }} />{[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 48 }} />)}</div>;
}
