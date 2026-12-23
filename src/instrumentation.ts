// Structured request logging with duration for every request Next.js handles errors for,
// plus a startup line. Per-request timing for handlers is in lib/log.ts (timed()).
export function register() {
  console.log(JSON.stringify({ level: "info", msg: "server_start", time: new Date().toISOString() }));
}

export async function onRequestError(err: unknown, request: { path: string; method: string }, context: { routePath: string; routeType: string }) {
  console.error(JSON.stringify({ level: "error", msg: "request_error", time: new Date().toISOString(), path: request.path, method: request.method, route: context.routePath, type: context.routeType, error: (err as Error).message }));
}
