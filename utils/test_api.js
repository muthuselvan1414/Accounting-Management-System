const http = require('http');

function request(path, method, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: JSON.parse(data || '{}')
        });
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  try {
    console.log('1. Attempting login...');
    const loginRes = await request('/api/auth/login', 'POST', { username: 'admin', password: 'admin123' });
    console.log('Login Status:', loginRes.statusCode);
    console.log('Login Body:', loginRes.body);

    const cookie = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'][0] : '';
    console.log('Session Cookie:', cookie);

    if (!cookie) {
      console.log('Failed to get session cookie.');
      return;
    }

    console.log('\n2. Attempting to add accounting entry...');
    const entryRes = await request('/api/accounting/entry', 'POST', {
      date: '2026-07-05',
      time: '14:30',
      stockName: 'Milk',
      stockRate: '38',
      sellingRate: '45',
      quantity: '20',
      salary: '0',
      diesel: '0',
      ebBill: '0',
      snacks: '0',
      vehicle: '0',
      other: '0',
      otherDesc: '',
      notes: 'API test entry'
    }, { 'Cookie': cookie });
    console.log('Add Entry Status:', entryRes.statusCode);
    console.log('Add Entry Body:', entryRes.body);

    console.log('\n3. Fetching dashboard summary...');
    const dashRes = await request('/api/dashboard/summary', 'GET', null, { 'Cookie': cookie });
    console.log('Dashboard Status:', dashRes.statusCode);
    console.log('Dashboard Body:', dashRes.body);

    console.log('\n4. Fetching records...');
    const recRes = await request('/api/records?page=1&limit=10', 'GET', null, { 'Cookie': cookie });
    console.log('Records Status:', recRes.statusCode);
    console.log('Records Count:', recRes.body.data ? recRes.body.data.length : 'N/A');
    console.log('First Record:', recRes.body.data ? recRes.body.data[0] : 'N/A');
  } catch (e) {
    console.error('Error in API test:', e.message);
  }
}

run();
