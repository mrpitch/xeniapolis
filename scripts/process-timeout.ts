// Timeout for tests that start a process. A script that takes a second or two on
// an idle machine took up to 39 s in a loaded container (issue #383), far past
// Vitest's default of 5 s.
export const PROCESS_TIMEOUT_MS = 120_000
