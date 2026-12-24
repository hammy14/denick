#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })
const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}
const MODEL = 'Claude Opus 4.8'
const PROJECT = {
  name: 'CardSparky Marketplace Enhancements 12232026',
  description: 'Two transaction features for the native C2C marketplace, salvaged from the removed Advanced/Phase8 mock: auction-format listings and Best Offer / negotiation. Built on the Done marketplace foundation (project 112: sellers, listings, browse, cart, feedback). Identity is already safe - the marketplace mount forces owner from the auth token - so the new endpoints only add seller-vs-buyer authorization (seller-only accept/counter; a seller cannot bid on their own lot). Key scope boundary: both features end in a purchase, and real payments live in project 110 (C2C), which is gated/Blocked. So settlement here terminates at the existing cart: when an auction is won or an offer is accepted, the item is placed in the buyer cart at the settled price, and actual payment stays project 110s job - this project does NOT depend on 110 to ship. Auctions close lazily on read (no cron for now): the first read after auction_ends_at marks the lot ended, picks the highest bidder as winner, and carts the item idempotently. Schema changes are additive and idempotent; existing listings default to listing_type fixed. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: Auctions ──
  {
    title: 'Auction data model + create/edit auction listings',
    description: 'Extend the listing model to support timed auctions alongside fixed-price listings, and let sellers create/edit an auction. Additive, idempotent migrations; existing rows default to fixed.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Add columns to marketplace_listings (idempotent ALTER ... catch): listing_type VARCHAR default "fixed", starting_bid, current_bid, min_increment, bid_count, auction_ends_at DATETIME NULL, highest_bidder_owner VARCHAR NULL.\n2. Create marketplace_bids table (id, listing_id, bidder_owner, amount, created_at, indices on listing_id).\n3. Extend POST /listings and PUT /listings/:id to accept and validate auction fields (require starting_bid, min_increment, auction_ends_at in the future when listing_type=auction).\n4. Default current_bid to starting_bid and bid_count to 0 on auction create.\n5. Ensure fixed-price create/edit is unchanged when listing_type is absent.\n6. Verify migrations run idempotently and existing listings read back as fixed.',
  },
  {
    title: 'Place-bid + bid-history endpoints (atomic, authorized)',
    description: 'Accept bids on an open auction with correct authorization and race-safe updates, and expose bid history.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. POST /listings/:id/bids: load the listing, verify listing_type=auction, status=active, and now < auction_ends_at.\n2. Authorize: reject if the bidder owner equals the listing owner (no self-bidding).\n3. Enforce amount >= current_bid + min_increment (or >= starting_bid for the first bid).\n4. Apply the bid race-safely with a conditional UPDATE ... SET current_bid=?, highest_bidder_owner=?, bid_count=bid_count+1 WHERE id=? AND current_bid < ?; insert the row into marketplace_bids only if the update affected a row.\n5. GET /listings/:id/bids returns the bid history (most recent first) with masked bidder identities.\n6. Return the updated auction state; test concurrent bids and under/over-increment cases.',
  },
  {
    title: 'Auction close/settle (lazy on read; winner carts the item)',
    description: 'Close auctions lazily (no cron for now). The first read after the end time settles the lot: mark it ended, pick the highest bidder as winner, and place the item in the winner cart at the final price. Idempotent so re-reads never double-cart.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add a settleIfEnded(listing) helper invoked from GET /listings/:id and /browse when listing_type=auction and now >= auction_ends_at and status=active.\n2. Transition status active -> ended (and -> sold if there was a winner) with a conditional UPDATE so only one settlement wins.\n3. If there is a highest_bidder_owner, insert the won item into marketplace_cart_items for the winner at current_bid (reuse the existing cart), guarded by a unique/exists check so re-reads do not double-add.\n4. If there were no bids, mark the lot ended with no winner.\n5. Make settlement idempotent and safe under concurrent reads.\n6. Verify a won auction appears exactly once in the winner cart and the listing reads as sold.',
  },
  {
    title: 'Auction UI (countdown, current bid, place-bid, bid history)',
    description: 'Front-end for auctions on the marketplace: create-auction option, auction cards with countdown and current bid, a place-bid control, bid history, and clear ended/won states.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Add an auction option to the create/edit-listing form (starting bid, min increment, end date/time).\n2. Render auction listings in browse with an Auction badge, current bid, and a live countdown to auction_ends_at.\n3. Build the listing detail view with a place-bid input enforcing the minimum next bid, calling POST /listings/:id/bids via authFetch.\n4. Show bid history and bid count; refresh state after a bid.\n5. Handle ended/won states (disable bidding, show winner/sold), and surface server validation errors.\n6. Build with npx vite build, deploy, and verify against the live endpoints.',
  },
  {
    title: 'Guard cart and browse for auctions (no Add-to-Cart on an open lot)',
    description: 'Prevent auctions from breaking the existing fixed-price buy flow: an open auction cannot be added to cart directly (only via winning), and browse distinguishes auction vs fixed. Fixed-price behavior stays identical.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL, impact: 4, effort: 2,
    plan: '1. In POST /cart, reject adding a listing whose listing_type=auction and status=active (return a clear error).\n2. Allow a won auction to be carted only by its winner (the settle step already carts it; block manual adds by others).\n3. Ensure /browse and /listings expose listing_type so the UI can branch.\n4. In the UI, hide or disable Add-to-Cart on open auctions and show a Bid action instead.\n5. Confirm the fixed-price add-to-cart and checkout path is unchanged.\n6. Test the auction and fixed paths side by side.',
  },
  // ── Phase 2: Best Offer ──
  {
    title: 'Offer data model + accepts_offers flag on listings',
    description: 'Let a seller enable Best Offer on a fixed-price listing and model buyer offers and seller responses.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Add accepts_offers TINYINT default 0 to marketplace_listings (idempotent ALTER).\n2. Create marketplace_offers table (id, listing_id, buyer_owner, amount, status default "pending", counter_amount NULL, expires_at NULL, created_at, updated_at) with indices on listing_id and buyer_owner.\n3. Define the status set: pending, accepted, countered, declined, expired, withdrawn.\n4. Extend POST/PUT /listings to toggle accepts_offers (only valid for fixed-price listings).\n5. Run the migration idempotently and confirm existing listings default to accepts_offers=0.\n6. Verify the schema reads back correctly.',
  },
  {
    title: 'Offer endpoints: make / accept / counter / decline',
    description: 'Negotiation endpoints with correct authorization: buyers make offers, sellers accept/counter/decline; an accepted or agreed offer carts the item at the agreed price.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. POST /listings/:id/offers (buyer): verify listing accepts_offers and is active, reject if buyer owner equals listing owner, prevent duplicate active offers per buyer.\n2. POST /offers/:id/accept and /offers/:id/decline (seller-only: verify the acting owner owns the listing).\n3. POST /offers/:id/counter (seller sets counter_amount, status=countered) and allow the buyer to accept a counter.\n4. On accept (or buyer accepting a counter), add the item to the buyer cart at the agreed price (reuse the cart) and mark the offer accepted.\n5. Handle expiry (expires_at -> expired) lazily on read.\n6. Return clear authorization/validation errors; test buyer, seller, and cross-user cases.',
  },
  {
    title: 'Offer UI (Make Offer, seller inbox, buyer status)',
    description: 'Front-end for Best Offer: a Make Offer control on offer-enabled listings, a seller offer inbox to accept/counter/decline, and a buyer view of offer status.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Add a Make Offer control to listings where accepts_offers is set, posting via authFetch.\n2. Build a seller offer inbox listing incoming offers with accept / counter / decline actions.\n3. Build a buyer view showing each offer status (pending, countered, accepted, declined, expired) with an accept-counter action.\n4. On accept, reflect the item being added to the cart at the agreed price.\n5. Handle loading/empty/error states and server validation errors.\n6. Build with npx vite build, deploy, and verify end to end.',
  },
  // ── Phase 3: Polish ──
  {
    title: 'Notifications: outbid, auction won/ended, offer received/accepted/countered',
    description: 'Reuse the wishlist notification pattern to keep buyers and sellers informed of marketplace events.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Reuse (or mirror) the wishlist notifications table/pattern for marketplace events, keyed by owner.\n2. Emit to the previous high bidder on outbid, and to the winner on auction won/ended (from the lazy settle step).\n3. Emit to the seller on offer received, and to the buyer on offer accepted/countered/declined.\n4. Expose a GET notifications endpoint and a mark-read action.\n5. Surface the notifications in the marketplace UI (badge/list) and allow mark-read.\n6. Build, deploy, and verify each event produces exactly one notification to the right owner.',
  },
]
function assertTasks(tasks) { tasks.forEach((t, i) => { const m = []; if (!t.assignee) m.push('assignee'); if (!t.model) m.push('model'); if (t.est_hours == null) m.push('est_hours'); if (m.length) throw new Error(`Task #${i + 1} "${t.title}" missing: ${m.join(', ')}`) }) }
async function main() {
  try {
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n = 0
    for (const t of TASKS) { await api('/pt/tasks', { ...t, project_id: id }); n++ }
    console.log(`Done - ${n} tasks`)
  } catch (e) { console.error('Error:', e.message); process.exit(1) }
}
main()
