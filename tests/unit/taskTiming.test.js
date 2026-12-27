/**
 * Regression tests for work-task timing transitions (task #2595, project #131).
 * Guards: measured actual_hours, start/resume anchoring, banking only when
 * running, excluding Blocked/Manual idle, and deriving actual_hours on Done.
 */
import { measuredActualHours, planTimingTransition, RUNNING } from '../../routes/taskTiming.js'

describe('measuredActualHours', () => {
  it('floors tiny/zero durations at 0.05 (a finished task is never 0h)', () => {
    expect(measuredActualHours(0)).toBe(0.05)
    expect(measuredActualHours(7)).toBe(0.05)
    expect(measuredActualHours(null)).toBe(0.05)
  })
  it('converts seconds to hours rounded to 2 decimals', () => {
    expect(measuredActualHours(3600)).toBe(1)
    expect(measuredActualHours(1800)).toBe(0.5)
    expect(measuredActualHours(5400)).toBe(1.5)
    expect(measuredActualHours(900)).toBe(0.25)
  })
})

describe('planTimingTransition', () => {
  it('does nothing when there is no status change', () => {
    expect(planTimingTransition(true, null)).toEqual({ anchor: false, setStartedAt: false, bank: false, deriveActualOnDone: false })
  })

  it('anchors the clock on entering In Progress (start)', () => {
    const p = planTimingTransition(false, RUNNING)
    expect(p.anchor).toBe(true)
    expect(p.setStartedAt).toBe(true)
    expect(p.bank).toBe(false)
    expect(p.deriveActualOnDone).toBe(false)
  })

  it('re-anchors on resume (already running) and does NOT bank the stale interval — no idle counted', () => {
    const p = planTimingTransition(true, RUNNING)
    expect(p.anchor).toBe(true)
    expect(p.bank).toBe(false)
  })

  it('banks the interval when leaving In Progress to Blocked', () => {
    const p = planTimingTransition(true, 'Blocked')
    expect(p.bank).toBe(true)
    expect(p.anchor).toBe(false)
    expect(p.deriveActualOnDone).toBe(false)
  })

  it('does not bank Blocked/Manual time when the clock was not running', () => {
    expect(planTimingTransition(false, 'Blocked').bank).toBe(false)
    expect(planTimingTransition(false, 'Manual').bank).toBe(false)
  })

  it('banks on Manual when running (hand-off stops the clock)', () => {
    expect(planTimingTransition(true, 'Manual').bank).toBe(true)
  })

  it('on Done: banks the final running interval and derives measured actual_hours', () => {
    const running = planTimingTransition(true, 'Done')
    expect(running.bank).toBe(true)
    expect(running.deriveActualOnDone).toBe(true)
    // Done from a non-running state (e.g. was Blocked) still derives, banks nothing.
    const notRunning = planTimingTransition(false, 'Done')
    expect(notRunning.bank).toBe(false)
    expect(notRunning.deriveActualOnDone).toBe(true)
  })
})
