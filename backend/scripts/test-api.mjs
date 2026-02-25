#!/usr/bin/env node
/**
 * Run against a live server: npm run dev (in one terminal), then: node scripts/test-api.mjs
 * Uses Node 18+ fetch. Base URL: http://localhost:3000
 */
const BASE = process.env.API_BASE || 'http://localhost:3000';

function log(name, ok, detail = '') {
  const status = ok ? 'PASS' : 'FAIL';
  console.log(`  [${status}] ${name}${detail ? ' – ' + detail : ''}`);
}

async function request(method, path, body = null, token = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

async function main() {
  console.log('Testing News API at', BASE, '\n');

  let authorToken;
  let articleId;

  // 1. Signup author
  const signup = await request('POST', '/auth/signup', {
    name: 'Script Author',
    email: 'script-author@test.com',
    password: 'Strong1!pass',
    role: 'author',
  });
  log('Signup (author)', signup.data.Success === true && signup.status === 201);
  if (!signup.data.Success) {
    console.log('    Response:', JSON.stringify(signup.data));
    return;
  }

  // 2. Duplicate email → 409
  const dup = await request('POST', '/auth/signup', {
    name: 'Same',
    email: 'script-author@test.com',
    password: 'Strong1!pass',
    role: 'reader',
  });
  log('Duplicate email returns 409', dup.status === 409 && dup.data.Errors);

  // 3. Login
  const login = await request('POST', '/auth/login', {
    email: 'script-author@test.com',
    password: 'Strong1!pass',
  });
  const hasToken = login.data.Success && login.data.Object && login.data.Object.token;
  log('Login returns JWT', hasToken);
  if (!hasToken) {
    console.log('    Response:', JSON.stringify(login.data));
    return;
  }
  authorToken = login.data.Object.token;

  // 4. Create article
  const create = await request('POST', '/articles', {
    title: 'Automated Test Article',
    content: 'This content is at least fifty characters long for validation requirements.',
    category: 'Tech',
    status: 'Published',
  }, authorToken);
  const created = create.data.Success && create.data.Object && create.data.Object.id;
  log('POST /articles (author)', created && create.status === 201);
  if (created) articleId = create.data.Object.id;

  // 5. GET /articles/me
  const me = await request('GET', '/articles/me?page=1&size=10', null, authorToken);
  const meOk = me.data.Success && Array.isArray(me.data.Object) && me.data.PageNumber === 1;
  log('GET /articles/me (paginated)', meOk);

  // 6. Public GET /articles (only published, not deleted)
  const feed = await request('GET', '/articles?page=1&size=10');
  const feedOk = feed.data.Success && Array.isArray(feed.data.Object) && feed.data.TotalSize !== undefined;
  log('GET /articles (public feed)', feedOk);

  // 7. GET /articles/:id (creates ReadLog)
  if (articleId) {
    const one = await request('GET', `/articles/${articleId}`);
    log('GET /articles/:id', one.data.Success && one.data.Object && one.data.Object.id === articleId);
  }

  // 8. Author dashboard
  const dash = await request('GET', '/author/dashboard?page=1&size=10', null, authorToken);
  const dashOk = dash.data.Success && Array.isArray(dash.data.Object);
  const hasTotalViews = dashOk && dash.data.Object.every((x) => 'TotalViews' in x);
  log('GET /author/dashboard (with TotalViews)', dashOk && hasTotalViews);

  // 9. Soft delete
  if (articleId) {
    const del = await request('DELETE', `/articles/${articleId}`, null, authorToken);
    log('DELETE /articles/:id (soft delete)', del.data.Success && del.status === 200);
  }

  // 10. GET deleted article → 404
  if (articleId) {
    const getDeleted = await request('GET', `/articles/${articleId}`);
    log('GET deleted article returns 404', getDeleted.status === 404 && getDeleted.data.Message && getDeleted.data.Message.includes('no longer available'));
  }

  // 11. Reader cannot access author endpoints
  const readerSignup = await request('POST', '/auth/signup', {
    name: 'Script Reader',
    email: 'script-reader@test.com',
    password: 'Strong1!pass',
    role: 'reader',
  });
  let readerToken;
  if (readerSignup.data.Success && readerSignup.data.Object) {
    const readerLogin = await request('POST', '/auth/login', { email: 'script-reader@test.com', password: 'Strong1!pass' });
    if (readerLogin.data.Object && readerLogin.data.Object.token) {
      readerToken = readerLogin.data.Object.token;
    }
  }
  if (readerToken) {
    const forbidden = await request('POST', '/articles', {
      title: 'Reader Tries',
      content: 'This content is at least fifty characters long for validation requirements.',
      category: 'Tech',
    }, readerToken);
    log('Reader cannot POST /articles (403)', forbidden.status === 403);
  }

  console.log('\nDone. Run unit tests with: npm test');
}

main().catch((err) => {
  console.error('Error:', err.message);
  console.log('\nIs the server running? Start with: npm run dev');
  process.exit(1);
});
