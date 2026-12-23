// Structured JSON logs, one line per event, so a log drain can query them.
export function log(level: "info" | "warn" | "error", msg: string, fields: Record<string, unknown> = {}) {
  console[level === "info" ? "log" : level](JSON.stringify({ level, msg, time: new Date().toISOString(), ...fields }));
}

export async function timed<T>(name: string, fn: () => Promise<T>, fields: Record<string, unknown> = {}): Promise<T> {
  const start = performance.now();
  try {
    return await fn();
  } finally {
    const ms = Math.round(performance.now() - start);
    log(ms > Number(process.env.SLOW_QUERY_MS ?? 200) ? "warn" : "info", name, { durationMs: ms, ...fields });
  }
}
