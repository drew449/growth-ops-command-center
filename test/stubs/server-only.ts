// Vitest runs adapter modules directly in Node, bypassing Next.js's
// webpack config (which is what normally turns `server-only` into a no-op
// for server bundles and an error for client bundles). This stub mirrors
// that no-op behavior so tests can import server-only modules directly —
// see the alias in vitest.config.ts.
export {};
