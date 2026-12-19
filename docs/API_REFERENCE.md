# TCG API Reference

## Overview

The TCG API provides unified access to trading card game data across 5 systems:
- Pokémon TCG
- Magic: The Gathering
- Yu-Gi-Oh!
- Star Wars: Unlimited
- Disney Lorcana

## Base URL

```
https://api.cardvaultindex.com/api
```

## Authentication

Currently, the API is open. Future versions will support API keys via the `X-API-Key` header.

## Rate Limiting

- **Standard Endpoints**: 100 requests/minute per IP
- **Aggregation Endpoints**: 50 requests/minute per IP
- **Rate Limit Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

## Response Format

All responses follow this format:

```json
{
  "success": true,
  "data": {},
  "pagination": {
    "total": 100,
    "page": 1,
    "pageSize": 20
  },
  "timestamp": "2026-05-31T12:00:00Z"
}
```

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input parameters",
    "details": {
      "field": "pageSize",
      "issue": "Must be between 1 and 100"
    }
  },
  "timestamp": "2026-05-31T12:00:00Z"
}
```

---

## Pokémon TCG API

### GET /pokemon/cards

Search and list Pokémon cards.

**Query Parameters:**
- `search` (string): Card name to search for
- `type` (string): Pokémon type (Fire, Water, Grass, etc.)
- `rarity` (string): Card rarity (Common, Uncommon, Rare, etc.)
- `page` (number): Page number (default: 1)
- `pageSize` (number): Items per page (default: 20, max: 100)

**Example:**
```bash
curl "https://api.cardvaultindex.com/api/pokemon/cards?search=Charizard&type=Fire&page=1&pageSize=20"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "sv04pt-1",
      "name": "Charizard ex",
      "type": "Fire",
      "rarity": "Ultra Rare",
      "hp": 120,
      "price": 45.99
    }
  ],
  "pagination": {
    "total": 150,
    "page": 1,
    "pageSize": 20
  }
}
```

### GET /pokemon/cards/:id

Get a specific Pokémon card by ID.

**Example:**
```bash
curl "https://api.cardvaultindex.com/api/pokemon/cards/sv04pt-1"
```

### GET /pokemon/sets

Get all Pokémon TCG sets.

**Query Parameters:**
- `search` (string): Set name to search for
- `page` (number): Page number (default: 1)
- `pageSize` (number): Items per page (default: 50, max: 250)

### GET /pokemon/trending

Get trending Pokémon cards.

**Query Parameters:**
- `timeframe` (string): day, week, or month (default: week)
- `limit` (number): Number of results (default: 20, max: 100)

### GET /pokemon/deck-builder/leaders

Get available Pokémon for deck building.

### POST /pokemon/deck-builder/validate

Validate a Pokémon deck (must have exactly 60 cards).

**Request Body:**
```json
{
  "cards": [
    {
      "id": "sv04pt-1",
      "quantity": 2
    }
  ],
  "format": "Standard"
}
```

### GET /pokemon/valuation/:cardId

Get card valuation information.

### GET /pokemon/grading/:cardId

Get grading information for a card.

### GET /pokemon/marketplace

Get marketplace listings for a card.

**Query Parameters:**
- `cardId` (string, required): Card ID
- `limit` (number): Number of listings (default: 10, max: 50)

---

## Magic: The Gathering API

### GET /mtg/cards

Search and list Magic cards.

**Query Parameters:**
- `search` (string): Card name
- `color` (string): Card color (W, U, B, R, G)
- `type` (string): Card type
- `rarity` (string): Card rarity
- `page` (number): Page number (default: 1)

### GET /mtg/sets

Get all Magic sets.

### GET /mtg/trending

Get trending Magic cards.

### GET /mtg/colors

Get Magic color information.

### GET /mtg/deck-builder/commanders

Get available commanders for deck building.

### POST /mtg/deck-builder/validate

Validate a Magic deck.

**Deck Requirements:**
- Standard: 60 cards
- Commander: 100 cards (with 1 commander)

### GET /mtg/meta

Get meta analysis data.

### GET /mtg/pricing/:cardId

Get pricing data for a card.

---

## Yu-Gi-Oh! API

### GET /yugioh/cards

Search and list Yu-Gi-Oh! cards.

**Query Parameters:**
- `search` (string): Card name
- `type` (string): Card type
- `attribute` (string): Card attribute
- `level` (number): Card level

### GET /yugioh/sets

Get all Yu-Gi-Oh! sets.

### GET /yugioh/trending

Get trending Yu-Gi-Oh! cards.

### GET /yugioh/archetypes

Get Yu-Gi-Oh! archetypes.

### GET /yugioh/banlist

Get current Yu-Gi-Oh! banlist.

### GET /yugioh/deck-builder/archetypes

Get available archetypes for deck building.

### POST /yugioh/deck-builder/validate

Validate a Yu-Gi-Oh! deck (40-60 cards).

### GET /yugioh/meta

Get meta analysis data.

### GET /yugioh/pricing/:cardId

Get pricing data for a card.

---

## Star Wars: Unlimited API

### GET /starwars/cards

Search and list Star Wars cards.

**Query Parameters:**
- `search` (string): Card name
- `aspect` (string): Card aspect (Heroism, Villainy, etc.)
- `type` (string): Card type (Unit, Event, Upgrade, Leader)

### GET /starwars/sets

Get all Star Wars sets.

### GET /starwars/trending

Get trending Star Wars cards.

### GET /starwars/deck-builder/leaders

Get available leaders for deck building.

### POST /starwars/deck-builder/validate

Validate a Star Wars deck (40-60 cards).

---

## Disney Lorcana API

### GET /lorcana/cards

Search and list Lorcana cards.

**Query Parameters:**
- `search` (string): Card name
- `color` (string): Card color
- `type` (string): Card type

### GET /lorcana/sets

Get all Lorcana sets.

### GET /lorcana/trending

Get trending Lorcana cards.

### GET /lorcana/deck-builder/characters

Get available characters for deck building.

### POST /lorcana/deck-builder/validate

Validate a Lorcana deck (40-60 cards).

---

## Cross-TCG Aggregation API

### GET /tcg/search

Search across all TCG systems.

**Query Parameters:**
- `q` (string, required): Search query
- `tcg` (string): Filter by TCG system (pokemon, mtg, yugioh, starwars, lorcana)
- `limit` (number): Number of results (default: 50, max: 200)

### GET /tcg/trending

Get trending cards across all systems.

**Query Parameters:**
- `timeframe` (string): day, week, or month
- `tcg` (string): Filter by TCG system
- `limit` (number): Number of results

### GET /tcg/sets

Get all sets from all systems.

### POST /tcg/compare

Compare cards across TCG systems.

**Request Body:**
```json
{
  "cardIds": ["card-id-1", "card-id-2", "card-id-3"]
}
```

### GET /tcg/portfolio

Get portfolio aggregation across all systems.

**Query Parameters:**
- `userId` (string, required): User ID

### GET /tcg/market-data

Get aggregated market data.

**Query Parameters:**
- `timeframe` (string): day, week, month, or year

### GET /tcg/stats

Get aggregated statistics across all systems.

---

## Error Codes

| Code | Status | Description |
|------|--------|-------------|
| VALIDATION_ERROR | 400 | Invalid input parameters |
| NOT_FOUND | 404 | Resource not found |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |
| INVALID_API_KEY | 401 | Invalid API key |

---

## Pagination

All list endpoints support pagination:

```json
{
  "pagination": {
    "total": 1000,
    "page": 1,
    "pageSize": 20
  }
}
```

**Parameters:**
- `page`: Current page (default: 1)
- `pageSize`: Items per page (default: 20, varies by endpoint)

---

## Caching

Responses are cached for performance:
- Card data: 5 minutes
- Set data: 10 minutes
- Trending data: 5 minutes

---

## Examples

### Search for Pokémon cards
```bash
curl "https://api.cardvaultindex.com/api/pokemon/cards?search=Pikachu&type=Electric"
```

### Get trending Magic cards
```bash
curl "https://api.cardvaultindex.com/api/mtg/trending?timeframe=week&limit=10"
```

### Search across all TCG systems
```bash
curl "https://api.cardvaultindex.com/api/tcg/search?q=Dragon&limit=50"
```

### Validate a Pokémon deck
```bash
curl -X POST "https://api.cardvaultindex.com/api/pokemon/deck-builder/validate" \
  -H "Content-Type: application/json" \
  -d '{
    "cards": [
      {"id": "sv04pt-1", "quantity": 2},
      {"id": "sv04pt-2", "quantity": 3}
    ],
    "format": "Standard"
  }'
```

---

## Support

For API support, contact: api-support@cardvaultindex.com

---

**Last Updated**: May 31, 2026  
**API Version**: 1.0.0
