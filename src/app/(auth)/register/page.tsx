import type { Metadata } from "next";
import { RegisterForm } from "../_components/AuthForms";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string; role?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <h1>Create an account</h1>
      <RegisterForm next={sp.next ? safeNext(sp.next) : undefined} role={sp.role === "vendor" ? "vendor" : "buyer"} />
    </>
  );
}
