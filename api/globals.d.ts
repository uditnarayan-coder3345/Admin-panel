/**
 * Minimal Node ambient typing so the API lib typechecks without @types/node.
 * The runtimes it targets (Vercel Node functions, the Vite dev server) always
 * provide `process`; `fetch`, `crypto` and Web `Request`/`Response` are global.
 */
declare const process: {
  env: Record<string, string | undefined>
  readonly versions: { node: string }
}
