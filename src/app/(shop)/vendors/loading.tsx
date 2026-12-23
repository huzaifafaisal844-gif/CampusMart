import { GridSkeleton } from "@/components/ProductCard";
export default function Loading() {
  return <div className="wrap catalogue"><div className="sk" style={{ height: 220, marginBottom: "2rem" }} /><GridSkeleton n={8} /></div>;
}
