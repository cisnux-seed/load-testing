import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export let options = {
  vus: 1,
  iterations: 10,
};

export default function () {
  const token = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0ODMyNTczLCJleHAiOjE3NTQ4MzM0NzMsImp0aSI6IjExZjE4YWViLTVlMjQtNDAwMS1hOTM2LTVlODIyNDEwYmMxZSJ9.fPFCax_SStarVtrUQqpribb6pvtrUdAVtOjX94Ul8NNrOMPNanpCBi_4BzUObXu4rWl0L1mcwvxOHiNqTcGNHg'; // 🔐 Replace with a valid Bearer token

  const url = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun/api/payment/balance';

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const res = http.get(url, params);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'message is correct': (r) => r.json('meta.message') === 'balance retrieved successfully',
    'currency is IDR': (r) => r.json('data.currency') === 'IDR',
  });

  console.log(`Balance: ${res.json('data.balance')}, Currency: ${res.json('data.currency')}`);
  sleep(1);
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `balance-summary-${timestamp}.html`;

  return {
    [filename]: htmlReport(data),
  };
}
