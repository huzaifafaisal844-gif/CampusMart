import { GridSkeleton } from "@/components/ProductCard";
export default function Loading() {
  return <div className="wrap catalogue"><div className="sk" style={{ height: 180, marginBlock: "3.5rem 2rem" }} /><GridSkeleton n={8} /></div>;
}
