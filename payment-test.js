import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

export let options = {
  vus: 1,
  iterations: 20,
};

export default function () {
  const token = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0MjcxMDUxLCJleHAiOjE3NTQyODE4NTAsImp0aSI6IjFlNzQxYzMyLTg4MDEtNGFmNC1iOWM4LTIwZmNkY2RmZmJmZCJ9.TmI-0KdIrBU7SOJq4Kl1sL4TeIFTPvxd7xV80Mp0nqlt3JLq72qOVWO10BRFGG5IOAtB2iVlEFn3AR6el98YSQ';

  const url = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun/api/payment/wallet/topup';

  const randomAmount = Math.floor(Math.random() * (15000 - 10000 + 1)) + 10000;

  const payload = JSON.stringify({
    amount: randomAmount,
    payment_method: 'SHOPEE_PAY',
    phone_number: '082181707745',
    description: 'Top up via Shopee Pay from different account',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  const res = http.post(url, payload, params);

  check(res, {
  'status is 200': (r) => r.status === 200,
  'response has message': (r) => r.json('meta.message') !== undefined,
});

  console.log(`Amount: ${randomAmount}, Status: ${res.status}, Response: ${res.body}`);

  sleep(1); // Add delay between requests to reduce rate limiting

  
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-'); // safe for filenames
  const fileName = `summary-${timestamp}.html`;

  return {
    [fileName]: htmlReport(data),
  };
}

