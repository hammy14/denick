/**
 * Test Setup (Vitest)
 *
 * The project standardized on Vitest (see package.json scripts and
 * vite.config.js `test`). This file provides a small `jest` -> `vi`
 * compatibility shim so older jest-style tests keep working, plus shared
 * mock-request/response helpers.
 */
import { vi, beforeEach } from 'vitest'

// Compatibility shim: let legacy tests that call jest.fn()/jest.spyOn() run.
globalThis.jest = vi

// Quiet noisy console output during tests (restored per-run by vitest).
globalThis.console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}

// Shared test utilities
globalThis.testUtils = {
  createMockRequest: (overrides = {}) => ({
    body: {}, params: {}, query: {}, headers: {}, method: 'GET', ...overrides,
  }),
  createMockResponse: () => {
    const res = {}
    res.statusCode = 200
    res.status = vi.fn().mockImplementation((c) => { res.statusCode = c; return res })
    res.json = vi.fn().mockReturnValue(res)
    res.send = vi.fn().mockReturnValue(res)
    res.end = vi.fn().mockReturnValue(res)
    res.set = vi.fn().mockReturnValue(res)
    res.cookie = vi.fn().mockReturnValue(res)
    res.clearCookie = vi.fn().mockReturnValue(res)
    return res
  },
  createMockNext: () => vi.fn(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}
