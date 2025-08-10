import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export let options = {
  vus: 1,
  iterations: 10,
};

export default function () {
  const token = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0ODM2OTkyLCJleHAiOjE3NTQ4Mzc4OTIsImp0aSI6IjM4YmU3ZjE0LWRhYTgtNGZkZC1iNjRiLTM0MmRiMTU0OTIzZiJ9.ApUGJnxUK40QboA8AFTOEdt4Z_EqnS8JB-cpkm-nCazX9zPxsq0SZbClaqt0LGeuP56-piYHTYBwbVWjFCIgKQ'; 

  const url = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun/api/payment/wallet?ewallet=SHOPEE_PAY';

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
