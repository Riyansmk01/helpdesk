import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function req(path, opts = {}, cookie = '') {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(opts.headers || {}),
    },
  });
  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : cookie;
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {}
  return { status: res.status, json, cookie: nextCookie };
}

async function login(identifier, password) {
  const res = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${identifier}: ${JSON.stringify(res.json)}`);
  assert.ok(res.cookie, `Missing session cookie for ${identifier}`);
  return { cookie: res.cookie, user: res.json.user };
}

async function run() {
  // 1. Unauthenticated privacy checks
  const anonTickets = await req('/api/tickets');
  assert.equal(anonTickets.status, 401, 'Anonymous GET /api/tickets must return 401');

  const anonComplaint = await req('/api/complaints', {
    method: 'POST',
    body: JSON.stringify({ problemTitle: 'Test' }),
  });
  assert.equal(anonComplaint.status, 401, 'Anonymous POST /api/complaints must return 401');

  const health = await req('/api/health');
  assert.equal(health.status, 200);

  const badHook = await req('/api/webhooks/supabase-auth-email', {
    method: 'POST',
    headers: { 'x-hook-secret': 'wrong-secret' },
    body: JSON.stringify({ user: { email: 'test@example.com' }, email_data: {} }),
  });
  assert.equal(badHook.status, 401, 'Invalid Supabase hook secret must return 401');

  // 2. User A creates a private ticket
  const userA = await login('user', 'user123');
  const created = await req(
    '/api/complaints',
    {
      method: 'POST',
      body: JSON.stringify({
        reporterName: 'Pengguna Layanan',
        reporterDept: 'ICT Center',
        category: 'Jaringan & Internet',
        subCategory: 'WiFi Tidak Terhubung / Putus-putus',
        problemTitle: '[TEST-PRIVACY] Uji isolasi tiket antar user',
        problemDescription: 'Pengujian otomatis isolasi privasi dan nomor antrean.',
      }),
    },
    userA.cookie
  );
  assert.equal(created.status, 201, `Create ticket failed: ${JSON.stringify(created.json)}`);
  const ticketId = created.json.ticket.id;
  assert.ok(created.json.ticket.queueNumber >= 1, 'Created ticket should have active queueNumber');

  try {
    const userAList = await req('/api/tickets', {}, userA.cookie);
    assert.equal(userAList.status, 200);
    assert.ok(userAList.json.tickets.some((t) => t.id === ticketId), 'Owner must see own ticket');

    // 3. User B must NOT see User A's ticket anywhere
    const userB = await login('usertest', 'testing123');
    const userBList = await req('/api/tickets', {}, userB.cookie);
    assert.equal(userBList.status, 200);
    assert.equal(
      userBList.json.tickets.some((t) => t.id === ticketId),
      false,
      'Another user must never receive someone else ticket in GET /api/tickets'
    );

    const userBDetail = await req(`/api/tickets/${ticketId}`, {}, userB.cookie);
    assert.equal(userBDetail.status, 403, 'Another user reading detail must get 403');

    const userBComment = await req(
      `/api/tickets/${ticketId}/comments`,
      { method: 'POST', body: JSON.stringify({ message: 'Intip tiket' }) },
      userB.cookie
    );
    assert.equal(userBComment.status, 403, 'Another user commenting must get 403');

    const userBCsat = await req(
      `/api/tickets/${ticketId}/csat`,
      { method: 'POST', body: JSON.stringify({ rating: 1 }) },
      userB.cookie
    );
    assert.equal(userBCsat.status, 403, 'Another user rating CSAT must get 403');

    const userBTech = await req('/api/users/technicians', {}, userB.cookie);
    assert.equal(userBTech.status, 403, 'Standard user accessing staff technicians must get 403');

    // 4. Admin validation & cleanup
    const adminByUsername = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'admin', password: 'admin123' }),
    });
    assert.equal(adminByUsername.status, 401, 'Admin login without email must be rejected');

    const admin = await login('admin@gmail.com', 'admin123');
    const techs = await req('/api/users/technicians', {}, admin.cookie);
    assert.equal(techs.status, 200);
    assert.ok(techs.json.technicians.length >= 1, 'Admin must receive technicians list');

    const badAdminEmail = await req(
      `/api/users/${admin.user.id}`,
      { method: 'PUT', body: JSON.stringify({ email: '' }) },
      admin.cookie
    );
    assert.equal(badAdminEmail.status, 400, 'Admin cannot clear email via PUT /api/users/:id');

    // 5. Register -> Me -> Logout -> Login flow verification
    const uniqueSuffix = Date.now().toString(36);
    const regUsername = `reg_${uniqueSuffix}`;
    const regEmail = `reg_${uniqueSuffix}@example.com`;
    const regRes = await req('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: regUsername,
        name: 'Pengguna Daftar Baru',
        email: regEmail,
        password: 'password123',
      }),
    });
    assert.equal(regRes.status, 201, `Register failed: ${JSON.stringify(regRes.json)}`);
    const newUserId = regRes.json.user.id;
    assert.equal(regRes.json.user.role, 'user');

    try {
      const meRes = await req('/api/auth/me', {}, regRes.cookie);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.json.user.id, newUserId);

      const profRes = await req(
        '/api/auth/profile',
        { method: 'PUT', body: JSON.stringify({ name: 'Nama Profil Baru', username: regUsername, email: regEmail }) },
        regRes.cookie
      );
      assert.equal(profRes.status, 200, `Profile update failed: ${JSON.stringify(profRes.json)}`);
      assert.equal(profRes.json.user.name, 'Nama Profil Baru');

      const pwdRes = await req(
        '/api/auth/password',
        { method: 'PUT', body: JSON.stringify({ currentPassword: 'password123', newPassword: 'password456' }) },
        regRes.cookie
      );
      assert.equal(pwdRes.status, 200, 'Password update must succeed');

      const reloginRes = await req('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: regUsername, password: 'password456' }),
      });
      assert.equal(reloginRes.status, 200, 'Newly registered user must be able to log in with updated password');
    } finally {
      await req(`/api/users/${newUserId}`, { method: 'DELETE' }, admin.cookie);
    }
  } finally {
    const admin = await login('admin@gmail.com', 'admin123');
    const purged = await req(`/api/tickets/${ticketId}/permanent`, { method: 'DELETE' }, admin.cookie);
    assert.equal(purged.status, 200, 'Test ticket must be purged cleanly');
  }

  console.log('ALL PRIVACY & RBAC TESTS PASSED');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
