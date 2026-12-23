"use client";
// CSR: polls the uncached stock endpoint so the number stays live while the rest of the page is static.
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });

export function StockBadge({ id, initial }: { id: number; initial: number }) {
  const { data, error } = useSWR<{ stock: number }>(`/api/products/${id}/stock`, fetcher, {
    refreshInterval: 5000, fallbackData: { stock: initial }, revalidateOnMount: true,
  });
  const stock = data?.stock ?? initial;
  const text = error ? "Stock unavailable" : stock === 0 ? "Sold out" : stock <= 3 ? `Only ${stock} left` : `${stock} in stock`;
  return <p className={`stock ${stock === 0 ? "out" : stock <= 3 ? "low" : ""}`} role="status" aria-live="polite"><span className="dot" aria-hidden="true" />{text}</p>;
}
