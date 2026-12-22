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
  name: 'CardSparky C2C Marketplace 12212026',
  description: 'Project 2 of 2 for the CardSparky Sell section. Builds the in-house peer-to-peer (C2C) card marketplace the Sell tabs were architected for but never finished (Path B). The cart, checkout, shipping, and seller-ecosystem backends already exist as unmounted code with no tables; this project mounts and completes them responsibly. Scope: server-side multi-seller cart, checkout wired to real totals, real payments via Stripe Connect, EasyPost shipping labels, seller onboarding/payouts/escrow with KYC, verification/badges/feedback/metrics, buyer-seller disputes/refunds, and tax/legal compliance. Depends on the strategy spike and backend audit in the companion project "CardSparky Sell eBay Selling & Hygiene 12212026", and on the payment-processor decision (PAYMENT_PROCESSOR_DECISION.md).',
  status: 'Active',
  site_id: 1
}

const TASKS = [
  // ── Phase 1: Cart & Checkout ─────────────────────────────────
  {
    title: 'Server-side multi-seller cart (mount shoppingCart.js + tables)',
    description: 'The cart is localStorage-only today, so it does not persist across devices and is invisible to the backend. Mount the existing shoppingCart.js route, create the shopping_carts/cart_items/sellers tables its service expects, and make the cart owner-scoped and server-backed while keeping the multi-seller grouping the UI already renders.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Create idempotent migrations for shopping_carts, cart_items, and sellers.\n2. Mount shoppingCart.js in server.js under requireAuth and force owner scoping.\n3. Wire ShoppingCart.jsx to the API, migrating any localStorage cart on first load.\n4. Preserve per-seller grouping and shipping-cost display.\n5. Handle add/update/remove/clear against the server.\n6. Test multi-seller carts across sessions and devices.'
  },
  {
    title: 'Connect Checkout totals to the real cart',
    description: 'CheckoutFlow uses hardcoded totals ($119.99 / $6.00 / $125.99) unrelated to the cart. Wire the order summary, per-seller subtotals, shipping, and tax to the actual server-side cart so the amount charged matches what the user is buying.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Load the server cart into the checkout on entry.\n2. Replace hardcoded summary values with computed subtotal/shipping/tax.\n3. Compute per-seller totals for multi-seller orders.\n4. Recompute on quantity/shipping changes.\n5. Pass the authoritative amount to the payment step (server recomputes to prevent tampering).\n6. Test single- and multi-seller totals against the cart.'
  },
  {
    title: 'Real payments via Stripe Connect (hosted checkout + webhooks)',
    description: 'Implement real payment processing for marketplace orders using Stripe Connect so funds can be split to sellers and the platform. Use hosted/Elements checkout (no raw card data on our servers), a webhook that marks orders paid and triggers fulfillment, and the existing paymentService order/payment/refund tables (which already have stripe_* columns). Requires a Stripe account + Connect configuration (Manual prerequisite).',
    type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 14, model: MODEL,
    plan: '1. Add the Stripe Node SDK and STRIPE_* env keys (account/Connect set up by hand).\n2. Create PaymentIntents (or Checkout Sessions) with application fee + transfers to seller connected accounts.\n3. Mount checkout.js and wire the payment step to Stripe Elements/hosted checkout.\n4. Implement a signed Stripe webhook that sets order/payment status and triggers fulfillment.\n5. Persist stripe_payment_id/charge_id via paymentService.\n6. Handle failures/retries and test with Stripe test cards end to end.'
  },
  {
    title: 'Order history and confirmation emails',
    description: 'Give buyers an order history view and send order-confirmation emails on successful payment, using the order_confirmations table and confirmation-token flow already present in paymentService/checkout.js.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Build a buyer order-history view backed by /checkout order endpoints.\n2. Generate a confirmation record + token on paid orders.\n3. Send a confirmation email via the existing mail transport.\n4. Include order items, per-seller breakdown, and tracking placeholders.\n5. Add a resend-confirmation path.\n6. Test the full paid-order to email flow.'
  },
  // ── Phase 2: Shipping ────────────────────────────────────────
  {
    title: 'Mount shipping.js + EasyPost labels, rates, and tracking',
    description: 'shippingService.js already integrates EasyPost for rates, label purchase, and tracking, but shipping.js is unmounted and there is no EasyPost key. Mount the route, wire a real EasyPost account/key (Manual prerequisite), and connect ShippingLabelGenerator to live carriers/rates/labels with a buyer-pays, seller-ships model (real seller from-addresses, not a single warehouse).',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 2, est_hours: 10, model: MODEL,
    plan: '1. Create an EasyPost account and set EASYPOST_API_KEY (done by hand).\n2. Create the shipping tables the service expects and mount shipping.js under requireAuth.\n3. Replace the warehouse-ZIP assumption with the seller from-address for each shipment.\n4. Wire carriers/rates/label-purchase/void/tracking to the live endpoints.\n5. Store label + tracking on the order.\n6. Test rate shopping and a real test label end to end.'
  },
  {
    title: 'Address validation before label purchase',
    description: 'Validate and normalize buyer and seller addresses (via EasyPost address verification) before purchasing a label, to cut failed deliveries and wasted label spend.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Call EasyPost address verification on checkout/ship address entry.\n2. Surface corrections/warnings to the user for confirmation.\n3. Block label purchase on hard-invalid addresses.\n4. Store the normalized address on the order.\n5. Test with known-good and known-bad addresses.'
  },
  {
    title: 'International shipping and customs support',
    description: 'Enable international orders using internationalShippingService.js: customs forms/declarations, restricted-country handling, and duties/taxes messaging, so sellers can ship abroad.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 2, effort: 3,
    plan: '1. Wire internationalShippingService into the shipping flow.\n2. Collect customs info (contents, value, HS code) for international destinations.\n3. Generate customs forms via EasyPost.\n4. Handle restricted/embargoed countries.\n5. Show duties/taxes responsibility messaging to buyers.\n6. Test an international rate + customs label in sandbox.'
  },
  {
    title: 'Shipment tracking webhooks to order status',
    description: 'Subscribe to EasyPost tracking webhooks and update order status automatically as shipments move (in transit, delivered, exception), so buyers and sellers see live status without manual refresh.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Register an EasyPost tracking webhook endpoint.\n2. Verify webhook signatures.\n3. Map tracking events to order/shipment statuses.\n4. Update the order and notify buyer/seller on key transitions.\n5. Handle delivery-exception states.\n6. Test with EasyPost test tracking events.'
  },
  // ── Phase 3: Seller Ecosystem & Compliance ───────────────────
  {
    title: 'Seller onboarding, payouts, and escrow (Stripe Connect + KYC)',
    description: 'Build the seller side of the marketplace: onboard sellers onto Stripe Connect (Express) with identity/KYC verification, hold funds and release to sellers on delivery/confirmation (escrow-style), and handle payouts, fees, and refunds. This is the largest and most compliance-sensitive piece of the marketplace.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'XL',
    assignee: 'Eric', phase: 3, est_hours: 24, model: MODEL, impact: 5, effort: 5,
    plan: '1. Add Stripe Connect Express onboarding with hosted KYC.\n2. Store connected-account IDs and onboarding/verification status per seller.\n3. Split marketplace payments (application fee + transfer) to seller accounts.\n4. Implement fund hold and release on delivery/confirmation (escrow behavior).\n5. Handle payouts, negative balances, and refund reversals.\n6. Gate listing/selling on completed onboarding.\n7. Test the full onboard to payout to refund lifecycle in Stripe test mode.'
  },
  {
    title: 'Seller verification, badges, feedback, and metrics',
    description: 'Mount and complete the existing seller ecosystem (sellerVerification.js, sellerBadges.js, sellerFeedback.js, sellerFilter.js, sellerMetrics.js, featuredSellers.js): verification workflow, badges (New/Verified/Gold Star/Certified), buyer feedback/reviews, performance metrics, verified-seller filtering, and the featured-seller program.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L',
    assignee: 'Eric', phase: 3, est_hours: 14, model: MODEL, impact: 3, effort: 4,
    plan: '1. Create the tables the seller services expect (idempotent migrations).\n2. Mount the seller*.js routes under requireAuth with correct authorization.\n3. Build the verification workflow and badge assignment rules.\n4. Wire buyer feedback/reviews tied to completed orders.\n5. Compute seller metrics from real order/feedback data.\n6. Add verified-seller filtering and the featured-seller surface.\n7. Test the end-to-end seller reputation flow.'
  },
  {
    title: 'Buyer/seller dispute and refund workflow',
    description: 'Build a dispute and refund workflow for marketplace orders (item not received, not as described, damaged), with evidence, seller response window, resolution, and refunds through Stripe. paymentService already has refund tables to build on. This replaces the fake Dispute Resolution mock in the Tools tab with a real process tied to actual orders.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L',
    assignee: 'Eric', phase: 3, est_hours: 12, model: MODEL, impact: 4, effort: 4,
    plan: '1. Model disputes against orders with reason codes and evidence uploads.\n2. Implement a seller response window and status machine.\n3. Add an admin/mediation resolution step.\n4. Issue refunds via Stripe and reverse transfers where needed.\n5. Notify both parties at each transition.\n6. Reflect dispute status on the order and seller metrics.\n7. Test the full dispute-to-refund lifecycle.'
  },
  {
    title: 'Marketplace tax (1099-K) and ToS/legal compliance',
    description: 'Address the legal and tax obligations of facilitating peer sales: 1099-K reporting thresholds and seller tax info collection, sales-tax facilitation, and marketplace Terms of Service / seller agreement. Largely Manual/legal work that must be completed before the marketplace can go live.',
    type: 'Spike', status: 'Manual', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 8, model: MODEL, impact: 5, effort: 2,
    plan: '1. Determine 1099-K thresholds and what seller tax info must be collected (leverage Stripe Connect tax reporting).\n2. Assess marketplace sales-tax facilitation obligations by state.\n3. Draft/obtain a marketplace ToS and seller agreement (legal review).\n4. Add required tax-info collection to seller onboarding.\n5. Define record-keeping and reporting cadence.\n6. Produce a compliance checklist that gates go-live.'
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
