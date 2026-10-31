/**
 * Regression tests for the Phase 1 / Phase 2 fixes in routes/_helpers.js
 * (Denick project #87, task 2113). Locks in:
 *  - getPool() resolver (pool-key drift fix, task 2092)
 *  - escapeLike() wildcard escaping (task 2093)
 *  - vEnum() role allow-list (role model, task 2094)
 *  - validatePassword() / bcryptCost() (password policy, task 2101)
 *  - csrfProtection() (task 2098)
 *  - requireAuth() cookie + Bearer acceptance (task 2098)
 */
import { describe, it, expect, beforeAll } from 'vitest'
import jwt from 'jsonwebtoken'
import {
  getPool,
  escapeLike,
  vEnum,
  validatePassword,
  bcryptCost,
  csrfProtection,
  requireAuth,
} from '../../routes/_helpers.js'

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-for-helpers'
})

describe('getPool (pool-key drift fix)', () => {
  const pools = { tex7275_Auth: { id: 'auth' }, tex7275_Magic: { id: 'magic' } }
  it('resolves an exact key', () => {
    expect(getPool(pools, 'tex7275_Auth')).toBe(pools.tex7275_Auth)
  })
  it('resolves by case-insensitive substring (legacy "Auth" key)', () => {
    expect(getPool(pools, 'Auth')).toBe(pools.tex7275_Auth)
  })
  it('returns undefined when nothing matches', () => {
    expect(getPool(pools, 'tex7275_Nope')).toBeUndefined()
  })
  it('is safe with missing args', () => {
    expect(getPool(null, 'Auth')).toBeUndefined()
    expect(getPool(pools, '')).toBeUndefined()
  })
})

describe('escapeLike (LIKE wildcard escaping)', () => {
  it('escapes %, _ and backslash with a backslash', () => {
    expect(escapeLike('a%b_c\\d')).toBe('a\\%b\\_c\\\\d')
  })
  it('leaves ordinary text untouched', () => {
    expect(escapeLike('hello')).toBe('hello')
  })
  it('does NOT emit the old corrupt literal', () => {
    expect(escapeLike('%')).not.toContain('75abdaf2')
  })
})

describe('vEnum (role allow-list)', () => {
  it('accepts admin and viewer', () => {
    expect(vEnum('admin', ['admin', 'viewer'])).toBe('admin')
    expect(vEnum('viewer', ['admin', 'viewer'])).toBe('viewer')
  })
  it('rejects values outside the allow-list', () => {
    expect(vEnum('superuser', ['admin', 'viewer'])).toBeNull()
  })
})

describe('validatePassword (policy)', () => {
  it('rejects short passwords', () => {
    expect(validatePassword('ab1')).toMatch(/at least 8/)
  })
  it('requires a letter and a number', () => {
    expect(validatePassword('12345678')).toMatch(/letter/)
    expect(validatePassword('abcdefgh')).toMatch(/number/)
  })
  it('accepts a compliant password (returns null)', () => {
    expect(validatePassword('abcd1234')).toBeNull()
  })
})

describe('bcryptCost (configurable)', () => {
  it('defaults to 12 when unset/invalid', () => {
    delete process.env.BCRYPT_COST
    expect(bcryptCost()).toBe(12)
    process.env.BCRYPT_COST = '99'
    expect(bcryptCost()).toBe(12) // out of range
  })
  it('honors a valid override', () => {
    process.env.BCRYPT_COST = '13'
    expect(bcryptCost()).toBe(13)
    delete process.env.BCRYPT_COST
  })
})

describe('csrfProtection (double-submit)', () => {
  it('skips safe methods', () => {
    const req = testUtils.createMockRequest({ method: 'GET' })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    csrfProtection(req, res, next)
    expect(next).toHaveBeenCalled()
  })
  it('exempts Bearer-authenticated writes', () => {
    const req = testUtils.createMockRequest({ method: 'POST', headers: { authorization: 'Bearer abc' } })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    csrfProtection(req, res, next)
    expect(next).toHaveBeenCalled()
  })
  it('blocks a cookie write with no CSRF header (403)', () => {
    const req = testUtils.createMockRequest({ method: 'POST', headers: { cookie: 'denick_csrf=tok123' } })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    csrfProtection(req, res, next)
    expect(res.statusCode).toBe(403)
    expect(next).not.toHaveBeenCalled()
  })
  it('passes a cookie write with a matching CSRF header', () => {
    const req = testUtils.createMockRequest({ method: 'POST', headers: { cookie: 'denick_csrf=tok123', 'x-csrf-token': 'tok123' } })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    csrfProtection(req, res, next)
    expect(next).toHaveBeenCalled()
  })
})

describe('requireAuth (cookie + Bearer)', () => {
  const token = () => jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '5m' })
  it('401 without a token', () => {
    const req = testUtils.createMockRequest({ method: 'GET' })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    requireAuth(req, res, next)
    expect(res.statusCode).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })
  it('accepts a Bearer token', () => {
    const req = testUtils.createMockRequest({ headers: { authorization: `Bearer ${token()}` } })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    requireAuth(req, res, next)
    expect(next).toHaveBeenCalled()
    expect(req.user.id).toBe(1)
  })
  it('accepts the httpOnly cookie token', () => {
    const req = testUtils.createMockRequest({ headers: { cookie: `denick_token=${token()}` } })
    const res = testUtils.createMockResponse()
    const next = testUtils.createMockNext()
    requireAuth(req, res, next)
    expect(next).toHaveBeenCalled()
    expect(req.user.role).toBe('admin')
  })
})
