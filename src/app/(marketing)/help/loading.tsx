export default function Loading() {
  return (
    <div className="wrap stack" aria-busy="true" aria-label="Loading help" style={{ paddingBlock: "3rem" }}>
      <div className="sk" style={{ height: 48, width: 320 }} />
      {[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 72 }} />)}
    </div>
  );
}
