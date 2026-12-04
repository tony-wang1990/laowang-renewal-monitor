// FX rates: free public source, no API key required.
// Source: https://open.er-api.com/v6/latest/USD (ExchangeRate-API free endpoint)
// Rates are cached for 12h; on failure the app keeps working with the
// last cached rates, and falls back to "original currency only" display.
const https = require('https');

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
let cache = { base: 'USD', rates: null, updatedAt: 0 };

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { timeout: 8000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    }).on('error', reject).on('timeout', () => reject(new Error('fx timeout')));
  });
}

async function refreshRates() {
  try {
    const data = await fetchJson('https://open.er-api.com/v6/latest/USD');
    if (data && data.result === 'success' && data.rates) {
      cache = { base: 'USD', rates: data.rates, updatedAt: Date.now() };
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

async function getRates() {
  if (!cache.rates || Date.now() - cache.updatedAt > CACHE_TTL_MS) {
    await refreshRates();
  }
  return cache;
}

// Convert amount from `from` currency to `to` currency (via USD base).
// Returns null when no rate is available (caller shows original currency).
function convert(amount, from, to) {
  if (!cache.rates) return null;
  from = (from || 'USD').toUpperCase();
  to = (to || 'USD').toUpperCase();
  if (from === to) return amount;
  const rFrom = cache.rates[from];
  const rTo = cache.rates[to];
  if (!rFrom || !rTo) return null;
  const inUsd = amount / rFrom;
  return inUsd * rTo;
}

module.exports = { getRates, convert, refreshRates };
