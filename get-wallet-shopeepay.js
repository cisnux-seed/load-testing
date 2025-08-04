import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export let options = {
  vus: 1,
  iterations: 10,
};

export default function () {
  const token = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0MjcxMDUxLCJleHAiOjE3NTQyODE4NTAsImp0aSI6IjFlNzQxYzMyLTg4MDEtNGFmNC1iOWM4LTIwZmNkY2RmZmJmZCJ9.TmI-0KdIrBU7SOJq4Kl1sL4TeIFTPvxd7xV80Mp0nqlt3JLq72qOVWO10BRFGG5IOAtB2iVlEFn3AR6el98YSQ'; 

  const url = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun/api/payment/wallet?wallet=SHOPEE_PAY';

  const params = {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
  };

  const res = http.get(url, params);

  console.log(`Raw response: ${res.body}`);

  let body;
  try {
    body = res.json();
  } catch (e) {
    console.error('❌ Failed to parse JSON:', e.message);
    return;
  }

  check(res, {
    'status is 200': () => res.status === 200,
    'message is correct': () => body.meta?.message === 'account retrieved successfully',
    'provider is SHOPEE_PAY': () => body.data?.provider === 'SHOPEE_PAY',
    'currency is IDR': () => body.data?.currency === 'IDR',
  });

  console.log(`✅ Balance: ${body.data?.balance}, Provider: ${body.data?.provider}`);
  sleep(1);
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return {
    [`wallet-shopeepay-summary-${timestamp}.html`]: htmlReport(data),
  };
}
