export default function Loading() {
  return (
    <div className="stack product-form" aria-busy="true" aria-label="Loading product form">
      <div className="sk" style={{ height: 40, width: 240 }} />
      {[1, 2, 3, 4, 5].map((i) => <div key={i} className="sk" style={{ height: 56 }} />)}
      <div className="sk" style={{ height: 44, width: 200 }} />
    </div>
  );
}
