export function NotApproved({ status }: { status?: string }) {
  return (
    <div className="notice" style={{ borderLeftColor: "var(--red)" }} role="status">
      {status === "suspended"
        ? "Your shop is suspended, so its listings are hidden. Contact the Student Affairs Office."
        : "Your shop is waiting for approval by the Student Affairs Office. You can list products once it's approved."}
    </div>
  );
}
