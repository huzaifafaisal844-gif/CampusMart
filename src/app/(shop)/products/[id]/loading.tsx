// Shown on client navigation into a product that isn't cached yet: picture, title, price and the reserve box.
export default function Loading() {
  return (
    <div className="wrap" aria-busy="true" aria-label="Loading product">
      <div className="sk" style={{ height: 16, width: 220, marginBlock: "1.5rem" }} />
      <div className="product-main">
        <div className="sk" style={{ aspectRatio: "4 / 3" }} />
        <div className="stack">
          <div className="sk" style={{ height: 44, width: "80%" }} />
          <div className="sk" style={{ height: 20, width: "40%" }} />
          <div className="sk" style={{ height: 36, width: 140 }} />
          <div className="sk" style={{ height: 96 }} />
          <div className="sk" style={{ height: 52 }} />
        </div>
      </div>
    </div>
  );
}
