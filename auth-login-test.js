import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';


// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  vus: 1,          // 10 virtual users
  iterations: 20,  // Maximum 100 requests total
  duration: '30s',  // Maximum duration of 30 seconds
  
  // Thresholds to define test success criteria
  // thresholds: {
  //   http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
  //   http_req_failed: ['rate<0.1'],    // Error rate should be below 10%
  //   errors: ['rate<0.1'],             // Custom error rate should be below 10%
  // },
};

// Base URL - update this to match your service endpoint
const BASE_URL = 'https://kong-proxy-one-gate-payment.apps.ocp-one-gate-payment.skynux.fun';

// Test data
const loginPayload = {
  username: 'john_doe',
  password: '@Skywalker21'
};

export default function () {
  // Headers for the request
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  // Make the login request
  const response = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify(loginPayload),
    { headers: headers }
  );

  // Check response status and content
  const result = check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
    'response has access_token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.data && body.data.access_token;
      } catch (e) {
        return false;
      }
    },
    'response has refresh_token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.data && body.data.refresh_token;
      } catch (e) {
        return false;
      }
    },
    'response has correct meta code': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.meta && body.meta.code === '200';
      } catch (e) {
        return false;
      }
    },
    'response has success message': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.meta && body.meta.message && body.meta.message.includes('logged in successfully');
      } catch (e) {
        return false;
      }
    }
  });

  // Track errors
  errorRate.add(!result);

  // Log response details for debugging (only for failed requests)
  if (response.status !== 200) {
    console.log(`Request failed with status ${response.status}: ${response.body}`);
  }

  // Small sleep between requests to simulate realistic user behavior
  sleep(0.1); // 100ms sleep
}

// Setup function - runs once before the test starts
export function setup() {
  console.log('Starting login performance test...');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Virtual Users: ${options.vus}`);
  console.log(`Max Iterations: ${options.iterations}`);
  console.log('---');
}

// Teardown function - runs once after the test ends
export function teardown(data) {
  console.log('---');
  console.log('Login performance test completed!');
}

export function handleSummary(data) {
  return {
    'auth-test-summary.html': htmlReport(data, { 
      title: 'Authentication Login Performance Test Report',
      description: 'Performance test results for /api/auth/login endpoint'
    }),
    'auth-test-summary.json': JSON.stringify(data, null, 2),
  };
}
