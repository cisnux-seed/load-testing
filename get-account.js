import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export let options = {
  vus: 1,
  iterations: 10,
};

export default function () {
  const token = 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlzcyI6Imh0dHBzOi8vYm5pLmNvLmlkIiwiaWF0IjoxNzU0MjcxMDUxLCJleHAiOjE3NTQyODE4NTAsImp0aSI6IjFlNzQxYzMyLTg4MDEtNGFmNC1iOWM4LTIwZmNkY2RmZmJmZCJ9.TmI-0KdIrBU7SOJq4Kl1sL4TeIFTPvxd7xV80Mp0nqlt3JLq72qOVWO10BRFGG5IOAtB2iVlEFn3AR6el98YSQ';

  const url = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun/api/payment/account';

  const params = {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  };

  const res = http.get(url, params);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'message is correct': (r) => r.json('meta.message') === 'account retrieved successfully',
  });

  console.log(`Status: ${res.status}, Message: ${res.json('meta.message')}`);
  sleep(1);
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `account-summary-${timestamp}.html`;

  return {
    [fileName]: htmlReport(data),
  };
}
