// Pure work-task timing helpers, extracted from the progress route so the
// transition decisions are unit-testable. These decide WHAT to do; the route
// applies it with the database clock (NOW()/TIMESTAMPDIFF) so client/server
// clock skew can never corrupt the measured total.

export const RUNNING = 'In Progress'

// Measured actual_hours from banked seconds: 2 decimals, floored at 0.05 so a
// completed task never records zero.
export function measuredActualHours(seconds) {
  const s = Number(seconds) || 0
  return Math.max(0.05, Math.round((s / 3600) * 100) / 100)
}

// Decide the timing actions for a status transition:
//   anchor             - (re)start the clock now (set work_started_at = NOW)
//   setStartedAt       - set started_at if not already set
//   bank               - add the open interval to accumulated and stop the clock
//   deriveActualOnDone - compute measured actual_hours (unless an explicit value overrides)
// Entering In Progress anchors (a prior session's abandoned open interval is
// discarded, never banked, so cross-session idle isn't counted). Leaving In
// Progress banks only if the clock was running. Blocked/Manual are just "not
// running", so their time is never counted.
export function planTimingTransition(wasRunning, nextStatus) {
  if (!nextStatus) return { anchor: false, setStartedAt: false, bank: false, deriveActualOnDone: false }
  if (nextStatus === RUNNING) {
    return { anchor: true, setStartedAt: true, bank: false, deriveActualOnDone: false }
  }
  return {
    anchor: false,
    setStartedAt: false,
    bank: !!wasRunning,
    deriveActualOnDone: nextStatus === 'Done',
  }
}
