import { GridSkeleton } from "@/components/ProductCard";
export default function Loading() {
  return (
    <div className="wrap catalogue">
      <div className="cat-head"><div className="sk" style={{ height: 48, width: 280 }} /></div>
      <div className="cat-body"><div className="sk" style={{ height: 320 }} /><GridSkeleton n={12} /></div>
    </div>
  );
}
