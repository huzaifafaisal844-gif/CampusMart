"use client";
// Client: pending state and inline field errors from the login/register Server Actions.
import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/lib/actions/auth";

function Field({ id, label, type = "text", errors, ...rest }: { id: string; label: string; type?: string; errors?: string[] } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} aria-invalid={errors ? true : undefined} aria-describedby={errors ? `${id}-err` : undefined} {...rest} />
      {errors && <p className="err" id={`${id}-err`}>{errors[0]}</p>}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="stack" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <Field id="email" label="Email" type="email" autoComplete="email" required errors={state?.fields?.email} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" required errors={state?.fields?.password} />
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="btn btn-red" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p className="muted">New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></p>
    </form>
  );
}

export function RegisterForm({ next, role }: { next?: string; role: "buyer" | "vendor" }) {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="stack" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <Field id="name" label="Full name" autoComplete="name" required errors={state?.fields?.name} />
      <Field id="email" label="University email" type="email" autoComplete="email" required errors={state?.fields?.email} />
      <Field id="password" label="Password" type="password" autoComplete="new-password" required minLength={8} errors={state?.fields?.password} />
      <fieldset className="field">
        <legend className="label">I want to</legend>
        <div className="rating-pick">
          <label><input type="radio" name="role" value="buyer" defaultChecked={role === "buyer"} /> Buy</label>
          <label><input type="radio" name="role" value="vendor" defaultChecked={role === "vendor"} /> Sell (needs approval)</label>
        </div>
      </fieldset>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="btn btn-red" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="muted">Already registered? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link></p>
    </form>
  );
}
