// Firefox exposes the promise-based `browser` namespace; Chromium exposes
// `chrome` (promise-returning under MV3). One expression serves both.
export const api = globalThis.browser ?? globalThis.chrome;
