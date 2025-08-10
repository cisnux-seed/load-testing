import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export const options = {
  vus: 1,
  iterations: 20,
  thresholds: {
    checks: ['rate==1.0'],           // semua checks harus lulus
    // jangan paksa http_req_failed==0 kalau backend kadang balas non-2xx
    // http_req_failed: ['rate<0.2'], // (opsional) longgarkan kalau perlu
  },
};

const BASE_URL = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun';
const TOKEN = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0ODM4MDMyLCJleHAiOjE3NTQ4Mzg5MzIsImp0aSI6ImMyNDYzNjA3LWJjZWYtNDgxZi1iZGZkLWFhMTIwNjIyN2YyOSJ9.apv1O6ij_wG9S8AYL2qSIv9QHKoZfBqBrhjK1s6VNTPL-2vYsgbCm_YDGCb1WaY8pb__ygA9syM9dlRNtOeSMg';

// ===== Toggle retry =====
const ENABLE_RETRY = false;   // <-- set true kalau mau retry
const MAX_RETRIES  = 2;       // total attempt = 1 + MAX_RETRIES saat ENABLE_RETRY=true

// ===== Custom metrics untuk "transaksi" level bisnis =====
const tx_total   = new Counter('tx_total');
const tx_success = new Counter('tx_success');
const tx_failed  = new Counter('tx_failed');

// ---------- util ----------
function parseJsonSafe(res) {
  try {
    const ct = (res.headers['Content-Type'] || '').toLowerCase();
    if (!ct.includes('application/json')) return null;
    return res.json();
  } catch { return null; }
}

function postWithRetry(url, body, params, maxRetries = 0) {
  let attempt = 0, backoff = 0.5; // detik
  while (true) {
    const res = http.post(url, JSON.stringify(body), params);
    if (res.status >= 200 && res.status < 300) return res;

    const transient = res.status === 429 || res.status === 409 || (res.status >= 500 && res.status < 600);
    if (!transient || attempt >= maxRetries) return res;

    sleep(backoff); backoff *= 2; attempt += 1;
  }
}

// ---------- test ----------
export default function () {
  const amount = Math.floor(Math.random() * 5001) + 10000; // 10k–15k

  const payload = {
    amount,
    payment_method: 'SHOPEE_PAY', // sesuai kebutuhan backend topup
    phone_number: '082181707745',
    description: 'Top up via Shopee Pay from different account',
  };

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${TOKEN}`,
    'Idempotency-Key': `${__VU}-${__ITER}-${Date.now()}`,
  };

  // === penting: jika ENABLE_RETRY=false maka Total Requests == iterations ===
  const url = `${BASE_URL}/api/payment/wallet/topup`;
  const res = ENABLE_RETRY
    ? postWithRetry(url, payload, { headers }, MAX_RETRIES)
    : http.post(url, JSON.stringify(payload), { headers });

  // hitung transaksi (1 per iterasi)
  tx_total.add(1);
  if (res.status >= 200 && res.status < 300) tx_success.add(1);
  else tx_failed.add(1);

  const body = parseJsonSafe(res) || {};
  check(res, {
    'status is success (2xx)': (r) => r.status >= 200 && r.status < 300,
    'meta.message present when provided': () =>
      body?.meta?.message !== undefined ? typeof body.meta.message === 'string' : true,
  });

  console.log(`iter=${__ITER} status=${res.status} amount=${amount} body=${(res.body || '').slice(0, 180)}`);
  sleep(1);
}

export function handleSummary(data) {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  return { [`summary-${ts}.html`]: htmlReport(data) };
}
