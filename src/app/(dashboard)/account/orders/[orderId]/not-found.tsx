import Link from "next/link";
export default function OrderNotFound() {
  return (
    <div className="empty" style={{ paddingBlock: "2rem" }}>
      <h1>Order not found</h1>
      <p className="muted">There&apos;s no order with that number on your account.</p>
      <Link className="btn" href="/account/orders">Your orders</Link>
    </div>
  );
}
