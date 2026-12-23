#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const MODEL = 'Claude Opus 4.8'

// Project #112 was already created in a prior run; add tasks to it (ASCII-only
// to satisfy the latin1 `plan` column - no arrows/em-dashes/curly quotes).
const FOUNDATION_PROJECT_ID = 112

const TASKS = [
  // ---- Phase 1: Seller & Listing Model ----
  {
    title: 'Seller profile + "become a seller" registration (no payments)',
    description: 'Add a seller identity to CardSparky with no payment/KYC coupling: a sellers record tied to an owner, a "Become a seller" action, and an editable seller profile (display name, bio, return/shipping policy text). This is the non-payment half split out of the old #2378; Stripe Connect payouts/KYC live in the gated #110.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 10, model: MODEL, impact: 5, effort: 4,
    plan: '1. Design an owner-scoped sellers table (id, owner, seller_name, bio, policies, status, created_at) with an idempotent migration.\n2. Add become-a-seller plus profile read/update endpoints (requireAuth, owner scoping).\n3. Build a seller profile view/edit UI under the Sell area.\n4. Gate marketplace listing creation on having an active seller profile.\n5. Validate inputs and block editing another owner profile.\n6. Test create/read/update of a seller profile.'
  },
  {
    title: 'Marketplace listing model: list a card for sale',
    description: 'A listings model so a seller can offer a specific card for sale on CardSparky (distinct from eBay). A listing references the seller plus the card with price, quantity, and condition, and can be published/unpublished. Owner-scoped and tamper-resistant.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL, impact: 5, effort: 4,
    plan: '1. Design a marketplace_listings table (seller/owner, card_id, price, quantity, condition, status, timestamps) with migration.\n2. Build CRUD plus publish/unpublish endpoints with requireAuth and ownership checks.\n3. Validate price/quantity server-side; reject listing a card the seller does not own.\n4. Add a "List for sale" action from My Cards using the card context.\n5. Build a seller listings management view.\n6. Test the full listing lifecycle: draft, publish, unpublish, delete.'
  },
  {
    title: 'Browse & buy surface + Add to Cart on listings',
    description: 'A buyer-facing surface that shows published marketplace listings from other sellers with an Add to Cart action, so the cart finally has a real source. Excludes the viewer own listings and out-of-stock items.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL, impact: 5, effort: 4,
    plan: '1. Build a GET endpoint for published marketplace_listings with filters (sport/player/price), excluding the viewer own.\n2. Build a browse grid UI with listing cards and an Add to Cart button.\n3. Wire Add to Cart to the cart API (depends on the cart task).\n4. Prevent adding own listings or out-of-stock quantities.\n5. Handle loading/empty/error states.\n6. Test browse to add-to-cart end to end.'
  },
  // ---- Phase 2: Cart ----
  {
    title: 'Server-side multi-seller cart (mount shoppingCart.js + tables)',
    description: 'The cart is localStorage-only today and has no backend. Mount the existing shoppingCart.js route, create the shopping_carts/cart_items/sellers tables its service expects, and make the cart owner-scoped and server-backed while keeping the multi-seller grouping the UI already renders. Re-homed from the former #2370.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Create idempotent migrations for shopping_carts, cart_items, and sellers.\n2. Mount shoppingCart.js under requireAuth with owner scoping.\n3. Reconcile the service schema with the marketplace listing model.\n4. Expose add/update/remove/clear plus group-by-seller and totals.\n5. Index owner and cart_id.\n6. Test multi-seller carts across sessions.'
  },
  {
    title: 'Wire ShoppingCart.jsx to the cart API + migrate localStorage',
    description: 'Replace ShoppingCart.jsx localStorage with the server cart API; on first load migrate any existing cardsparky_cart localStorage into the server cart, then clear it. Preserve the per-seller grouping and totals the UI already renders.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL, impact: 4, effort: 3,
    plan: '1. Load the cart from GET /cart on mount (owner-scoped).\n2. Migrate any cardsparky_cart localStorage into the server cart once, then clear it.\n3. Wire add/update-qty/remove/clear to the API.\n4. Preserve per-seller grouping and totals display.\n5. Add loading/empty/error states.\n6. Test persistence across sessions and devices.'
  },
  // ---- Phase 3: Seller Reputation ----
  {
    title: 'Seller verification, badges, feedback, and metrics',
    description: 'Mount and complete the existing seller ecosystem (sellerVerification.js, sellerBadges.js, sellerFeedback.js, sellerFilter.js, sellerMetrics.js, featuredSellers.js): verification workflow, badges, buyer feedback/reviews, performance metrics, and verified-seller filtering. Reputation data only (no payments). Re-homed from the former #2379.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L',
    assignee: 'Eric', phase: 3, est_hours: 14, model: MODEL,
    plan: '1. Create the tables the seller services expect (idempotent migrations).\n2. Mount the seller*.js routes under requireAuth with correct authorization.\n3. Build the verification workflow and badge-assignment rules.\n4. Wire buyer feedback/reviews tied to completed orders.\n5. Compute seller metrics from real order/feedback data.\n6. Add verified-seller filtering and test the reputation flow.'
  },
]

const PAYOUTS_TASK = {
  project_id: 110,
  title: 'Seller payouts / escrow / KYC (Stripe Connect)',
  description: 'The payment half split from the old #2378: onboard sellers onto Stripe Connect (Express) with identity/KYC, hold funds and release to sellers on delivery/confirmation (escrow-style), and handle payouts, fees, and refund reversals. Gated on a Stripe Connect account plus the legal go-live checklist (see SELL_STRATEGY_DECISION.md). The seller profile/registration half lives in the Marketplace Foundation project.',
  type: 'Enhancement', status: 'Blocked', priority: 'High', shirt_size: 'XL',
  assignee: 'Eric', phase: 2, est_hours: 18, model: MODEL, impact: 5, effort: 5,
  plan: '1. Add Stripe Connect Express onboarding with hosted KYC.\n2. Store connected-account IDs and onboarding/verification status per seller.\n3. Split marketplace payments (application fee plus transfer) to seller accounts.\n4. Hold funds and release on delivery/confirmation (escrow behavior).\n5. Handle payouts, negative balances, and refund reversals.\n6. Gate selling/payout on completed onboarding.\n7. Test onboard, payout, refund in Stripe test mode.'
}

function assertTasks(tasks) {
  tasks.forEach((t, i) => {
    const missing = []
    if (!t.assignee || !String(t.assignee).trim()) missing.push('assignee')
    if (!t.model || !String(t.model).trim()) missing.push('model')
    if (t.est_hours == null || t.est_hours === '') missing.push('est_hours')
    if (missing.length) throw new Error(`Task #${i + 1} "${t.title}" is missing: ${missing.join(', ')}`)
  })
}

async function main() {
  try {
    assertTasks([...TASKS, PAYOUTS_TASK])
    let count = 0
    for (const task of TASKS) {
      await api('/pt/tasks', { ...task, project_id: FOUNDATION_PROJECT_ID })
      count++
    }
    console.log(`Added ${count} tasks to Foundation project #${FOUNDATION_PROJECT_ID}`)
    const { id: payoutsId } = await api('/pt/tasks', PAYOUTS_TASK)
    console.log(`Added payouts task #${payoutsId} to existing project #110 (Blocked)`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}
main()
