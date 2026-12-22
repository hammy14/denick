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

const PROJECT = {
  name: 'CardSparky Sell eBay Selling & Hygiene 12212026',
  description: 'Project 1 of 2 for the CardSparky Sell section. Makes "selling" real through the already-built, credentialed eBay Manager (Path A), fixes safety/hygiene issues found across the Sell tabs, and brings the Sell UI in line with the shared design system. Scope: remove a PCI-risk raw-card-capture pattern in Checkout, audit the unmounted Sell backend, fix a Vite env bug in Shipping, let users list their tracked collection on eBay via the eBay Sell APIs (Inventory/Offer/Fulfillment), build the missing listings-drafts endpoint, persist eBay pricing rules, rebuild the eBay Dashboard, and verify the production eBay OAuth round-trip. Companion project "CardSparky C2C Marketplace 12212026" covers the in-house buy/sell marketplace (Path B).',
  status: 'Active',
  site_id: 1
}

const TASKS = [
  // ── Phase 1: Decisions & Safety ──────────────────────────────
  {
    title: 'Remove raw card/CVV capture from Checkout + MobileCheckout',
    description: 'CheckoutFlow.jsx and MobileCheckout.jsx collect raw card number, expiry, and CVV directly into React state and "process" payment with a setTimeout. Capturing raw PAN/CVV in app state is a PCI-DSS violation pattern and must never ship. Remove the raw card fields now; either disable the fake checkout behind a clear "coming soon" state or replace the fields with a processor-hosted element (Stripe Payment Element) placeholder so card data never touches our state or servers. Real payment wiring happens in the C2C Marketplace project.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Locate the card-number/expiry/CVV inputs and payment state in CheckoutFlow.jsx and MobileCheckout.jsx.\n2. Remove the raw card fields and the simulated setTimeout "payment" success path.\n3. Replace with a disabled "Payments coming soon" panel or a Stripe Payment Element mount point (no secrets, hosted fields only).\n4. Keep shipping/review steps intact so the flow still demos without handling card data.\n5. Grep the repo to confirm no code reads payment.cardNumber/cvv anywhere else.\n6. Build and smoke-test both the desktop and mobile checkout.'
  },
  {
    title: 'Spike: Sell strategy decision (C2C marketplace vs eBay-led)',
    description: 'Document the trade-offs between finishing the in-house C2C marketplace and leaning on eBay for selling, so the two Sell projects are sequenced with eyes open. Cover payment custody/escrow (Stripe Connect), seller KYC, 1099-K tax reporting, dispute/refund handling, fraud, and ToS/legal liability for facilitating sales, versus the lower-risk eBay-led path. Produce a short decision doc with a recommendation and the compliance checklist the marketplace project must satisfy.',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL, impact: 5, effort: 2,
    plan: '1. Summarize what each path requires (eBay-led vs in-house C2C).\n2. Research payment-custody obligations: Stripe Connect vs merchant-of-record, escrow, payout timing.\n3. Research compliance: seller KYC, 1099-K thresholds, sales-tax facilitation, dispute/chargeback liability.\n4. Weigh legal/ToS exposure of facilitating peer sales.\n5. Recommend a sequence (eBay-led first, marketplace as a gated follow-on) with a go/no-go checklist.\n6. Write the decision doc to docs/ and link it from both Sell projects.'
  },
  {
    title: 'Audit unmounted Sell backend & confirm build-readiness',
    description: 'Inventory the never-mounted Sell backend (checkout.js, shoppingCart.js, shipping.js, and the six seller*.js routes plus their services and the paymentService/shippingService layer) so the C2C Marketplace project can build on it with confidence. Catalog every endpoint, the tables each service expects, which tables do not yet exist, and any obvious gaps or drift. This replaces the earlier quarantine/delete option: since the marketplace is being built, the goal is a readiness map, not removal.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 4, effort: 2,
    plan: '1. List all unmounted Sell route files and the services they import.\n2. For each, enumerate endpoints and the DB tables referenced.\n3. Diff referenced tables against the live schema to find what must be created.\n4. Flag in-memory or stubbed storage (e.g. pricing Maps) that needs persistence.\n5. Note any Stripe/EasyPost integration points and required env keys.\n6. Produce a readiness map doc that the Marketplace project tasks can reference.'
  },
  {
    title: 'Fix Vite env bug and missing props in ShippingLabelGenerator',
    description: 'ShippingLabelGenerator.jsx reads process.env.REACT_APP_WAREHOUSE_ZIP (Create-React-App syntax) which is always undefined under Vite, so it silently falls back to a hardcoded ZIP. It is also rendered in App.jsx with no orderId/orderData props, so orderData?.shippingAddress is undefined and rates never load. Fix the env access to import.meta.env.VITE_* and make the component degrade gracefully (or receive proper order context) when no order is present.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Replace process.env.REACT_APP_WAREHOUSE_ZIP with import.meta.env.VITE_WAREHOUSE_ZIP and add the var to .env.example.\n2. Grep for any other process.env.REACT_APP_* usages in the frontend and fix them.\n3. Guard the rates fetch so it no-ops with a clear empty state when orderData is absent.\n4. Decide how the tab is entered (standalone vs from an order) and pass orderId/orderData accordingly.\n5. Build and verify no undefined-ZIP fallback and no console errors on an empty render.'
  },
  // ── Phase 2: eBay-led Selling ────────────────────────────────
  {
    title: 'List from collection: map My Cards to eBay Inventory SKUs',
    description: "Create the mapping layer that turns a user's tracked cards (CardValue in tex7275_IndCards) into eBay inventory items so they can sell what they already track. Define a SKU scheme, map card attributes (sport, year, set, card #, grade, condition) to eBay Inventory item fields and aspects, and expose an endpoint that creates/updates inventory items for the connected seller via the eBay Inventory API.",
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 2, est_hours: 12, model: MODEL,
    plan: '1. Design a deterministic SKU scheme keyed on owner + card identity.\n2. Map CardValue fields to eBay Inventory item attributes and required aspects per category.\n3. Add a server endpoint that upserts inventory items for the connected seller via the Inventory API.\n4. Persist the CardValue-to-SKU link so future updates sync.\n5. Handle condition/grade mapping and missing-aspect validation errors.\n6. Test against a sandbox seller account and confirm items appear in eBay.'
  },
  {
    title: 'Build /api/ebay/listings/drafts endpoint and table',
    description: "ListingManager.jsx fetches /api/ebay/listings/drafts, which does not exist; the code has an inline comment that it is using mock data as a fallback. Build the drafts endpoints (GET list, POST create, PUT update, DELETE) backed by a new ebay_listing_drafts table and the ebayListing service, then remove the mock fallback so the Listings tab shows real drafts.",
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Create the ebay_listing_drafts table migration (idempotent, owner-scoped).\n2. Implement GET/POST/PUT/DELETE /api/ebay/listings/drafts in the eBay routes with requireAuth.\n3. Back them with the ebayListing service and validate inputs.\n4. Remove the mock-data fallback in ListingManager.jsx and wire to the real endpoint.\n5. Add a publish-draft path that creates an eBay Offer from a draft.\n6. Test create/list/edit/delete and the empty state.'
  },
  {
    title: 'Persist eBay pricing rules and promotions to MySQL',
    description: 'ebayPricing.js stores priceRules and promotions in in-memory Maps, so every rule and promotion a seller configures is lost on server restart and is not shared across processes. Move this storage to MySQL tables so pricing automation survives restarts and is durable.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Design ebay_pricing_rules and ebay_promotions tables (owner-scoped, idempotent migrations).\n2. Replace the in-memory Maps in ebayPricing.js with table reads/writes.\n3. Preserve the existing endpoint contracts so PricingManager needs no changes.\n4. Backfill/seed nothing; start clean but handle empty state.\n5. Add indexes on owner and rule/promotion name.\n6. Restart the server and confirm rules/promotions persist.'
  },
  {
    title: 'Add "List on eBay" action from My Cards and Portfolio',
    description: 'Give users a one-click "List on eBay" action from My Cards and Portfolio that pre-fills a listing from the selected card (using the SKU mapping), lets them set price/quantity/policies, and publishes via the eBay Offer/Listing API. This is the user-facing payoff of the inventory mapping work.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 2, est_hours: 12, model: MODEL, impact: 5, effort: 4,
    plan: '1. Add a "List on eBay" button to card rows in My Cards and Portfolio (gated on eBay connection).\n2. Open a listing modal pre-filled from the card via the SKU mapping.\n3. Let the user set price, quantity, and fulfillment/return/payment policies.\n4. Create and publish the Offer via the eBay Offer/Listing API.\n5. Surface publish errors (missing aspects, policy issues) clearly.\n6. Reflect the published listing back in the eBay Manager Listings tab and test end to end.'
  },
  {
    title: 'Rebuild eBay Dashboard as a real summary and drop nested tabs',
    description: 'The eBay "Dashboard" sub-tab currently renders EbayDashboard, which just re-draws its own tab bar for the same four managers (Inventory/Listings/Orders/Pricing) nested inside the outer tabs. Replace it with a real summary: connection state, active listings count, open orders, 30-day sales total, and items needing attention, composed from the existing /inventory/stats and /orders/stats endpoints. Remove the duplicate nested tab bar.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Remove the nested tab bar from EbayDashboard so it is a true summary, not a second nav.\n2. Fetch /api/ebay/inventory/stats and /api/ebay/orders/stats/30.\n3. Render KPI cards (active listings, open orders, 30-day sales, attention items) using shared kpi-card styles.\n4. Add a connection-state banner tied to oauth/status.\n5. Handle loading/empty/error states.\n6. Verify the outer Dashboard tab now shows a summary and the other tabs are unaffected.'
  },
  {
    title: 'Verify production eBay OAuth round-trip and write-backs',
    description: 'Confirm the eBay integration works against a real production seller account, not just that endpoints exist. Verify the full OAuth connect/disconnect round-trip, that EBAY_ENVIRONMENT points at production (not sandbox), and that inventory create/update, offer publish, and order fulfillment writes actually reach eBay. Some steps are Manual (account/app config in the eBay developer portal).',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Confirm the registered redirect URI matches EBAY_REDIRECT_URI and the app is in production mode.\n2. Run the OAuth connect flow end to end with a real seller account and confirm token storage/encryption.\n3. Create/update an inventory item and confirm it appears in Seller Hub.\n4. Publish an offer and confirm the live listing.\n5. Record a test fulfillment and confirm tracking posts back to eBay.\n6. Document any portal/config steps that must be done by hand.'
  },
  // ── Phase 3: UI Consistency ──────────────────────────────────
  {
    title: 'Migrate Sell components to the shared design system',
    description: 'The Sell components ship bespoke CSS (shoppingCart.css, checkoutFlow.css, shippingLabelGenerator.css, etc.) instead of the shared design tokens and class names used elsewhere (--brand, --green, --red, --card, --border, kpi-card, opp-table, sub-tab). Migrate them so the Sell section matches the rest of the app visually.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Inventory bespoke CSS across the Sell components.\n2. Map ad-hoc colors/spacing to the shared CSS variables.\n3. Replace custom table/tab/card markup with shared class names where possible.\n4. Remove now-dead CSS files or trim them to component-specific rules.\n5. Verify dark mode and responsive behavior.\n6. Visually diff against other sections for consistency.'
  },
  {
    title: 'Merge MobileCheckout into one responsive CheckoutFlow',
    description: 'MobileCheckout.jsx duplicates CheckoutFlow.jsx as a separate mobile component. Consolidate into a single responsive checkout so there is one code path to maintain and no divergence between mobile and desktop.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Diff MobileCheckout against CheckoutFlow to catalog real differences.\n2. Fold mobile-specific layout into CheckoutFlow using responsive CSS.\n3. Remove MobileCheckout and update any imports/routes.\n4. Ensure the raw-card-capture removal (Phase 1) is reflected in the merged flow.\n5. Test the flow at mobile and desktop breakpoints.\n6. Confirm no references to the deleted component remain.'
  },
  {
    title: 'Add consistent loading, empty, and error states to Sell tabs',
    description: 'Loading, empty, and error states across the Sell tabs are inconsistent with the rest of the app. Standardize them (spinners/skeletons, friendly empty states, toast errors) so the Sell section feels cohesive.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL, impact: 2, effort: 2,
    plan: '1. Audit each Sell tab for missing loading/empty/error handling.\n2. Apply the app-standard loading indicator and empty-state pattern.\n3. Route fetch errors through the shared Toast system.\n4. Ensure buttons disable while actions are in flight.\n5. Verify behavior with slow/failed network simulation.'
  }
]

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
    assertTasks(TASKS)
    const { id: projectId } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${projectId}: ${PROJECT.name}`)
    let count = 0
    for (const task of TASKS) {
      await api('/pt/tasks', { ...task, project_id: projectId })
      count++
    }
    console.log(`Done — project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}
main()
