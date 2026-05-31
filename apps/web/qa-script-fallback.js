const http = require('http');

const ROUTES = [
  '/',
  '/demo',
  '/dashboard',
  '/dashboard/executive',
  '/dashboard/sessions',
  '/dashboard/settings'
];

async function checkRoute(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      resolve({ path, status: res.statusCode });
    }).on('error', (e) => {
      resolve({ path, status: 0, error: e.message });
    });
  });
}

async function runQA() {
  console.log('--- STARTING ROUTE REACHABILITY AUDIT ---');
  let hasError = false;
  
  for (const route of ROUTES) {
    const result = await checkRoute(route);
    if (result.status === 200) {
      console.log(`✅ ${result.path} - 200 OK`);
    } else {
      console.log(`❌ ${result.path} - FAILED (${result.status})`);
      hasError = true;
    }
  }

  console.log(`\n--- AUDIT COMPLETE ---`);
  process.exit(hasError ? 1 : 0);
}

runQA();
