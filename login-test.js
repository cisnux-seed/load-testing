import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';

export let options = {
  vus: 1,
  iterations: 10,
};

const BASE_URL = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun';

const loginPayload = {
  username: 'john_doe',
  password: '@Skywalker21',
};

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const res = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify(loginPayload), { headers });

  const body = res.json();

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response contains access_token': () => body?.data?.access_token !== undefined,
    'response contains refresh_token': () => body?.data?.refresh_token !== undefined,
    'meta code is 200': () => body?.meta?.code === '200',
    'message is successful': () => body?.meta?.message?.includes('logged in successfully'),
  });

  console.log(`✅ Status: ${res.status}, Message: ${body?.meta?.message}`);
  sleep(1);
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return {
    [`login-test-summary-${timestamp}.html`]: htmlReport(data),
  };
}
