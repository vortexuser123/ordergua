require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const crypto = require('crypto');
const app = express();
app.use(express.json(), helmet());

const pending = new Map(); // orderId -> { code, payload }

app.post('/api/order/submit', (req, res) => {
  const { amount } = req.body;
  const orderId = 'ORD-' + crypto.randomBytes(4).toString('hex');
  const highValue = amount >= 20000;
  if (!highValue) return res.json({ status: 'PROCESSING', orderId }); // auto-approve

  const code = ('' + Math.floor(100000 + Math.random() * 900000));
  pending.set(orderId, { code, payload: req.body, createdAt: Date.now() });
  // send code via email/SMS here…
  res.json({ status: 'VERIFY_REQUIRED', orderId });
});

app.post('/api/order/verify', (req, res) => {
  const rec = pending.get(req.body.orderId);
  if (!rec) return res.status(400).json({ error: 'not found/expired' });
  if (rec.code !== req.body.code) return res.status(401).json({ error: 'invalid code' });
  pending.delete(req.body.orderId);
  res.json({ status: 'APPROVED', orderId: req.body.orderId });
});

// cleanup
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of pending) if (now - v.createdAt > 15 * 60_000) pending.delete(k);
}, 60_000);

app.listen(3007, () => console.log('OrderGuard :3007'));
