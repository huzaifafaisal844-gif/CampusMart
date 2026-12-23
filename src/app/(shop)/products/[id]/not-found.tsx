import Link from "next/link";
export default function ProductNotFound() {
  return (
    <div className="wrap empty">
      <h1>That item isn&apos;t listed</h1>
      <p className="muted">It may have sold, been unlisted by its seller, or the link is wrong.</p>
      <Link className="btn" href="/products">Back to the catalogue</Link>
    </div>
  );
}
