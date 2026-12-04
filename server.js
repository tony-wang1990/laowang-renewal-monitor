// laowang-renewal-monitor — minimal viable web panel (v0.1)
// Stores items in a JSON file (DATA_FILE, default ./data/items.json).
// No database, no secrets in code. All credentials via environment variables.
const express = require('express');
const fs = require('fs');
const path = require('path');
const { getRates, convert } = require('./lib/rates');
const notify = require('./lib/notify');

const PORT = parseInt(process.env.PORT || '3000', 10);
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'items.json');
const BASE_CURRENCY = (process.env.BASE_CURRENCY || 'USD').toUpperCase();

const app = express();
app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function loadItems() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function saveItems(items) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

function daysLeft(expiry) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(expiry + 'T00:00:00');
  if (isNaN(d)) return null;
  return Math.round((d - now) / 86400000);
}

function withComputed(it) {
  const left = daysLeft(it.expiry);
  let status = 'ok';
  if (left === null) status = 'unknown';
  else if (left < 0) status = 'expired';
  else if (left <= 7) status = 'urgent';
  else if (left <= 30) status = 'soon';
  const out = { ...it, daysLeft: left, status };
  const cost = parseFloat(it.cost);
  if (!isNaN(cost) && it.currency) {
    const conv = convert(cost, it.currency, BASE_CURRENCY);
    out.costBase = conv === null ? null : Math.round(conv * 100) / 100;
    out.baseCurrency = BASE_CURRENCY;
  }
  return out;
}

app.get('/healthz', (req, res) => res.json({ ok: true, version: '0.1.0' }));

app.get('/api/items', async (req, res) => {
  const rates = await getRates();
  const items = loadItems().map(withComputed).sort((a, b) => {
    if (a.daysLeft === null) return 1;
    if (b.daysLeft === null) return -1;
    return a.daysLeft - b.daysLeft;
  });
  res.json({
    items,
    baseCurrency: BASE_CURRENCY,
    ratesUpdatedAt: rates.updatedAt || null,
    ratesAvailable: !!rates.rates,
  });
});

app.post('/api/items', async (req, res) => {
  const { name, type, expiry, cost, currency, cycle, provider, notes } = req.body || {};
  if (!name || !expiry) return res.status(400).json({ error: 'name and expiry are required' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return res.status(400).json({ error: 'expiry must be YYYY-MM-DD' });
  const items = loadItems();
  const item = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name: String(name).slice(0, 120),
    type: ['subscription', 'card', 'vps', 'domain', 'other'].includes(type) ? type : 'other',
    expiry,
    cost: cost === undefined || cost === '' ? null : Number(cost),
    currency: (currency || 'USD').toUpperCase().slice(0, 3),
    cycle: cycle || '',
    provider: (provider || '').slice(0, 120),
    notes: (notes || '').slice(0, 500),
    createdAt: new Date().toISOString(),
  };
  items.push(item);
  saveItems(items);
  await getRates();
  res.status(201).json(withComputed(item));
});

app.delete('/api/items/:id', (req, res) => {
  const items = loadItems();
  const idx = items.findIndex((i) => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  items.splice(idx, 1);
  saveItems(items);
  res.json({ ok: true });
});

app.get('/api/rates', async (req, res) => {
  const rates = await getRates();
  res.json({ base: 'USD', updatedAt: rates.updatedAt || null, available: !!rates.rates, count: rates.rates ? Object.keys(rates.rates).length : 0 });
});

// Reminder status + manual trigger (placeholder logic lives in lib/notify.js).
app.get('/api/reminders/status', (req, res) => {
  res.json({ configured: notify.configured(), remindDays: notify.config().remindDays });
});
app.post('/api/reminders/check', async (req, res) => {
  const result = await notify.notify(loadItems());
  res.json(result);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`laowang-renewal-monitor v0.1.0 listening on :${PORT} (base currency ${BASE_CURRENCY})`);
  // Daily reminder check (every 24h). First run 60s after start.
  setInterval(() => { notify.notify(loadItems()).catch((e) => console.error('[notify]', e)); }, 24 * 60 * 60 * 1000);
  setTimeout(() => { notify.notify(loadItems()).catch((e) => console.error('[notify]', e)); }, 60 * 1000);
});
