# Central Affiliate Config — wiring the remaining sites

Affiliate **tracking IDs** (Amazon tag, eBay Partner Network campaign ID, TCGplayer
Impact URL, …) are managed in **one place: the Denick Admin Portal**. Denick is the
single source of truth; each site reads its own IDs at **runtime** and builds its
affiliate links from them — no rebuild needed when an ID changes.

This doc is a build spec to connect the remaining sites. **CardVaultIndex (site 5)
is already done and is the reference implementation.**

---

## 1. Status

| Role | Where | Status |
|------|-------|--------|
| Source of truth (table, admin API, public endpoint, admin UI) | Denick | ✅ Built & deployed |
| Consumer integration | CardVaultIndex (site 5) | ✅ Built & deployed (reference) |
| Consumer integration | CardSparky (1), CaseCipher (2), SoccerBeacon (4), Dark History America (6) | ⬜ To do |

Denick itself (site 3) can read its own settings **directly from the DB** (same
process) if it ever needs programmatic tracking IDs; it does not need the consumer
pattern below.

## 2. Site ID registry (`routes/sites.js`)

| site_id | Site | Domain |
|--------:|------|--------|
| 1 | CardSparky | cardsparky.com |
| 2 | CaseCipher | casecipher.com |
| 3 | Denick | denick.com |
| 4 | SoccerBeacon | soccerbeacon.com |
| 5 | CardVaultIndex | cardvaultindex.com |
| 6 | Dark History America | darkhistoryamerica.com |

---

## 3. The contract (already live in Denick — do not rebuild)

**Storage:** table `affiliate_settings` in `tex7275_Content`
`(site_id INT, network VARCHAR(30), value VARCHAR(1000), updated_by, updated_at)`,
PK `(site_id, network)`. Networks in use: `amazon`, `ebay`, `tcgplayer` (extensible).

**Admin API (editor-gated, in `routes/contentManagement.js`):**
- `GET  /api/affiliate-settings?site_id=<id>` → `{ site_id, settings: { network: value }, rows }`
- `PUT  /api/affiliate-settings` body `{ site_id, settings: { amazon, ebay, tcgplayer } }` (upsert; empty string clears)

**Public, no-auth, cross-origin read (how sites consume it):**
```
GET https://denick.com/api/content/public/<site_id>
```
Response includes (alongside announcements/tips/news/affiliates):
```json
{
  "siteId": 5,
  "affiliate_settings": { "tcgplayer": "https://tcgplayer.pxf.io/c/XXXX/YYY/ZZZZ" }
}
```
Only non-empty values appear. `Access-Control-Allow-Origin: *`, `Cache-Control: max-age=60`.

**Admin UI:** Denick Admin Portal → **Affiliate Manager** → the **"Affiliate Tracking IDs"**
panel at the top. Select the target site in the site selector, fill the fields, **Save IDs**.

---

## 4. Consumer integration spec (do this per site)

Each site adds a tiny backend endpoint that fetches its IDs from Denick **server-side**
(keeps the browser same-origin, avoids CORS, and lets us cache + fall back), plus a
frontend change so link builders read the runtime values.

### 4a. Backend — add `GET /api/affiliate/config`

Fetch Denick's public endpoint for **this site's** `site_id`, cache ~10 min, and fall
back to the last good cache (then env) if Denick is briefly unreachable.

```js
// routes/affiliate.js (or wherever the site keeps its small routes)
let cfgCache = { data: null, exp: 0 }
const CFG_TTL_MS = 10 * 60 * 1000

router.get('/config', async (req, res) => {
  const now = Date.now()
  if (cfgCache.data && cfgCache.exp > now) return res.json(cfgCache.data)
  const envFallback = {
    amazon: process.env.VITE_AMAZON_TAG || '',
    ebay: process.env.VITE_EBAY_CAMPID || '',
    tcgplayer: process.env.VITE_TCGPLAYER_IMPACT_URL || '',
  }
  try {
    const base = process.env.DENICK_CONTENT_URL || 'https://denick.com/api/content/public'
    const siteId = process.env.AFFILIATE_SITE_ID // <-- set per site (see table above)
    const r = await fetch(`${base}/${siteId}`, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) throw new Error(`denick content ${r.status}`)
    const j = await r.json()
    const s = j.affiliate_settings || {}
    const data = { amazon: s.amazon || '', ebay: s.ebay || '', tcgplayer: s.tcgplayer || '' }
    cfgCache = { data, exp: now + CFG_TTL_MS }
    res.json(data)
  } catch (e) {
    res.json(cfgCache.data || envFallback)
  }
})
```

Mount it: `app.use('/api/affiliate', affiliateRouter)`.

**Per-site env** (in each site's server `.env`):
```
AFFILIATE_SITE_ID=<the site's id: 1 cardsparky, 2 casecipher, 4 soccerbeacon, 6 darkhistoryamerica>
# Optional — override the Denick source (e.g. internal loopback to skip public DNS/TLS):
# DENICK_CONTENT_URL=http://127.0.0.1:3001/api/content/public
```

> Note: if the site's reverse proxy caches `/api` responses, make sure this route is
> `Cache-Control: no-store` (or exclude it) so clients don't pin a stale config. The
> server-side `cfgCache` already handles efficiency.

### 4b. Frontend — read IDs at runtime

Seed the link builders with env as a fallback, then overwrite from the backend at startup.

```js
// src/config/affiliate.js (shape mirrors CardVaultIndex)
const config = {
  amazon: import.meta.env.VITE_AMAZON_TAG || '',
  ebay: import.meta.env.VITE_EBAY_CAMPID || '',
  tcgplayer: import.meta.env.VITE_TCGPLAYER_IMPACT_URL || '',
}
let loaded = false
export async function loadAffiliateConfig() {
  if (loaded) return config
  try {
    const r = await fetch('/api/affiliate/config')
    if (r.ok) {
      const d = await r.json()
      if (d?.amazon !== undefined) config.amazon = d.amazon || ''
      if (d?.ebay !== undefined) config.ebay = d.ebay || ''
      if (d?.tcgplayer !== undefined) config.tcgplayer = d.tcgplayer || ''
      loaded = true
    }
  } catch { /* keep fallback */ }
  return config
}
// Link builders read `config.amazon` / `config.ebay` / `config.tcgplayer` at call time.
```

Call it once at startup:
```js
// src/main.jsx
import { loadAffiliateConfig } from './config/affiliate.js'
loadAffiliateConfig()
```

Then each builder uses the runtime value. Example (TCGplayer Impact wraps the
destination as a `u=` param; eBay appends `campid`; Amazon appends `tag`):
```js
export function tcgplayerLink(query, game) {
  const dest = `https://www.tcgplayer.com/search/${CAT[game] || 'all'}/product?q=${encodeURIComponent(query)}`
  const impact = config.tcgplayer
  return impact ? `${impact}${impact.includes('?') ? '&' : '?'}u=${encodeURIComponent(dest)}` : dest
}
export function ebayLink(query) {
  const base = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}`
  return config.ebay ? `${base}&mkcid=1&mkrid=711-53200-19255-0&campid=${config.ebay}&toolid=10001&mkevt=1` : base
}
export function amazonLink(query) {
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}${config.amazon ? `&tag=${config.amazon}` : ''}`
}
```

> Non-TCG sites (CaseCipher, SoccerBeacon, Dark History America) may only use Amazon
> (and/or eBay). Implement only the networks that site actually links to; ignore the rest.

---

## 5. Per-site checklist

For each of CardSparky (1), CaseCipher (2), SoccerBeacon (4), Dark History America (6):

- [ ] Add `GET /api/affiliate/config` backend route (§4a), mounted at `/api/affiliate`.
- [ ] Set `AFFILIATE_SITE_ID` in that site's server `.env`.
- [ ] Ensure `/api/affiliate/config` is not edge-cached (`no-store`), or exclude it.
- [ ] Update the site's affiliate link builder to read runtime `config` + call `loadAffiliateConfig()` at startup (§4b).
- [ ] Deploy backend + frontend.
- [ ] In Denick Admin Portal → Affiliate Manager, select the site, enter its IDs, **Save**.
- [ ] Verify (below).

## 6. Verification (per site)

```bash
# 1. Denick exposes the site's settings:
curl -s https://denick.com/api/content/public/<site_id> | jq .affiliate_settings

# 2. The site's backend serves them (same-origin):
curl -s https://<site-domain>/api/affiliate/config
# -> {"amazon":"...","ebay":"...","tcgplayer":"..."}

# 3. In the browser, an affiliate link on a product/card page contains the IDs.
```

## 7. Gotchas

- **Runtime, not build-time:** changing an ID in Denick takes effect on the sites within
  the cache TTL (~10 min) with **no rebuild**. That's the whole point.
- **Per-site tracking IDs:** use a distinct Amazon tag / eBay campaign / TCGplayer link
  per site so revenue attributes correctly — one affiliate *account* can serve all sites.
- **Fallback chain:** runtime Denick value → last good server cache → build-time `VITE_*`
  env → untracked plain link. Links never break if Denick is down.
- **Same-origin:** the browser only ever calls the site's own `/api/affiliate/config`;
  it never calls Denick directly (no CORS to manage on the client).
- **Extensible:** to add a 4th network, add a field to the Denick admin panel's
  `SETTING_FIELDS` and read `config.<network>` in the consumer. No schema change needed
  (the table is network-agnostic).
