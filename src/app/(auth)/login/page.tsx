import type { Metadata } from "next";
import { LoginForm } from "../_components/AuthForms";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const raw = (await searchParams).next;
  const next = raw ? safeNext(raw) : undefined; // validated again on the server when the form posts
  return (
    <>
      <div><h1>Log in</h1>{next && <p className="muted">Log in to carry on where you were.</p>}</div>
      <LoginForm next={next} />
      <p className="muted small">Demo accounts (password <code>password123</code>): buyer@campusmart.test, vendor@campusmart.test, admin@campusmart.test</p>
    </>
  );
}
