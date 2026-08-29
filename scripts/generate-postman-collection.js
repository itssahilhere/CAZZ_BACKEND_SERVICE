/**
 * Generates the canonical CAZZ Email Service Postman collection.
 * Run: node scripts/generate-postman-collection.js
 */
const fs = require('fs');
const path = require('path');

const HELPERS = `
function getSetCookies() {
  return pm.response.headers
    .all()
    .filter(function (h) { return h.key.toLowerCase() === 'set-cookie'; })
    .map(function (h) { return h.value; })
    .join('\\n');
}

function extractCookieValue(cookieName) {
  const match = getSetCookies().match(new RegExp(cookieName + '=([^;]+)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function assertSuccessEnvelope(body) {
  pm.expect(body).to.be.an('object');
  pm.expect(body.success).to.eql(true);
  pm.expect(body.message).to.be.a('string').and.not.empty;
  pm.expect(body.timestamp).to.be.a('string');
  pm.expect(body.data).to.not.equal(undefined);
}

function assertErrorEnvelope(body) {
  pm.expect(body).to.be.an('object');
  pm.expect(body.code).to.be.a('string').and.match(/^CAZZ-/);
  pm.expect(body.description).to.be.a('string').and.not.empty;
  pm.expect(body.timestamp).to.be.a('string');
}

function assertPaginated(data) {
  pm.expect(data).to.be.an('object');
  pm.expect(data.items).to.be.an('array');
  pm.expect(data.page).to.be.a('number').and.at.least(1);
  pm.expect(data.limit).to.be.a('number').and.at.least(1);
  pm.expect(data.total).to.be.a('number').and.at.least(0);
  pm.expect(data.totalPages).to.be.a('number').and.at.least(0);
}

function isObjectId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
}

/**
 * Prefer Set-Cookie cazz_oauth_state, fall back to Location ?state=.
 * Stores authorization URL + state collection variables.
 */
function captureOAuthStart(providerHost, stateVar, urlVar) {
  const location = pm.response.headers.get('Location') || '';
  pm.expect(location).to.be.a('string').and.not.empty;
  pm.expect(location).to.include(providerHost);

  const cookieState = extractCookieValue('cazz_oauth_state');
  const locationStateMatch = location.match(/[?&]state=([^&]+)/);
  const locationState = locationStateMatch
    ? decodeURIComponent(locationStateMatch[1])
    : null;

  const state = cookieState || locationState;
  pm.expect(state, 'OAuth state from Set-Cookie or Location').to.not.eql(null);

  if (cookieState && locationState) {
    pm.expect(cookieState).to.eql(locationState);
  }

  pm.collectionVariables.set(stateVar, state);
  pm.collectionVariables.set(urlVar, location);
  console.log('Open this URL in a browser to consent:');
  console.log(location);
}

function captureAuthToken() {
  const token = extractCookieValue('cazz_token');
  pm.expect(token, 'cazz_token Set-Cookie').to.not.eql(null);
  pm.collectionVariables.set('sessionToken', token);
  return token;
}

function requireVar(name, hint) {
  const value = pm.collectionVariables.get(name);
  if (!value) {
    throw new Error('Missing collection variable "' + name + '". ' + (hint || ''));
  }
  return value;
}
`.trim();

function testScript(lines) {
  return [
    {
      listen: 'test',
      script: { type: 'text/javascript', exec: [HELPERS, ...lines] },
    },
  ];
}

function preScript(lines) {
  return [
    {
      listen: 'prerequest',
      script: { type: 'text/javascript', exec: lines },
    },
  ];
}

function events(pre, test) {
  return [...(pre || []), ...(test || [])];
}

function cookie(session) {
  return session
    ? [{ key: 'Cookie', value: 'cazz_token={{sessionToken}}', type: 'text' }]
    : [];
}

function oauthCookie(stateVar) {
  return [
    {
      key: 'Cookie',
      value: 'cazz_oauth_state={{' + stateVar + '}}',
      type: 'text',
    },
  ];
}

function noRedirect() {
  return { followRedirects: false };
}

function url(raw, parts, query) {
  const u = {
    raw,
    host: ['{{baseUrl}}'],
    path: parts,
  };
  if (query) u.query = query;
  return u;
}

function req(name, cfg) {
  const item = {
    name,
    request: {
      method: cfg.method,
      header: cfg.headers || [],
      url: cfg.url,
      description: cfg.description || '',
    },
    response: [],
  };
  if (cfg.event) item.event = cfg.event;
  if (cfg.noRedirect) item.protocolProfileBehavior = noRedirect();
  return item;
}

function folder(name, description, items) {
  return { name, description, item: items };
}

const collection = {
  info: {
    _postman_id: 'a1b2c3d4-e5f6-7890-abcd-cazz-email-canonical',
    name: 'CAZZ Email Service API',
    description: [
      'Canonical Postman suite for Auth, Mailboxes, Sync, and Thread-first Inbox.',
      '',
      '## CRITICAL: OAuth redirects',
      '- OAuth Start/Callback requests have **followRedirects: false**.',
      '- Do NOT use `curl --location` on `/auth/google` or `/mailboxes/*/connect`.',
      '- Start returns **302** + `Location` (Google/Microsoft) + `Set-Cookie: cazz_oauth_state`.',
      '- Following the redirect in curl/Postman yields provider HTML, not a JSON API response.',
      '',
      '## Manual OAuth steps',
      '1. Send **Start Google Login** (expect 302).',
      '2. Open collection variable `googleLoginAuthorizationUrl` in a browser and approve.',
      '3. Browser hits backend callback; that will fail cookie check in the browser — that is OK.',
      '4. Copy `code` from the browser address bar into `googleLoginCode`.',
      '5. Send **Complete Google Login** (Cookie supplies `cazz_oauth_state={{googleLoginState}}`).',
      '6. Repeat for mailbox connect with `googleMailbox*` variables (requires sessionToken).',
      '',
      '## Recommended run order',
      '00 Health → 01 Google Login → 02 Session → 03 Connect Gmail → 05 List Mailboxes → 06 Sync → 07 Threads → 08 Email Detail → 09 Negatives → 10 Cleanup (optional)',
      '',
      '## Auto-captured variables',
      '`sessionToken`, `userId`, `mailboxId`, `syncJobId`, `threadId`, `emailId`',
    ].join('\n'),
    schema:
      'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:4000', type: 'string' },
    { key: 'sessionToken', value: '', type: 'string' },
    { key: 'userId', value: '', type: 'string' },
    { key: 'mailboxId', value: '', type: 'string' },
    { key: 'syncJobId', value: '', type: 'string' },
    { key: 'threadId', value: '', type: 'string' },
    { key: 'emailId', value: '', type: 'string' },
    { key: 'googleLoginAuthorizationUrl', value: '', type: 'string' },
    { key: 'googleLoginState', value: '', type: 'string' },
    { key: 'googleLoginCode', value: '', type: 'string' },
    { key: 'googleMailboxAuthorizationUrl', value: '', type: 'string' },
    { key: 'googleMailboxState', value: '', type: 'string' },
    { key: 'googleMailboxCode', value: '', type: 'string' },
    { key: 'microsoftLoginAuthorizationUrl', value: '', type: 'string' },
    { key: 'microsoftLoginState', value: '', type: 'string' },
    { key: 'microsoftLoginCode', value: '', type: 'string' },
    { key: 'microsoftMailboxAuthorizationUrl', value: '', type: 'string' },
    { key: 'microsoftMailboxState', value: '', type: 'string' },
    { key: 'microsoftMailboxCode', value: '', type: 'string' },
  ],
  event: [
    {
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: [
          "const baseUrl = pm.collectionVariables.get('baseUrl') || 'http://localhost:4000';",
          "if (baseUrl.endsWith('/')) {",
          "  pm.collectionVariables.set('baseUrl', baseUrl.slice(0, -1));",
          '}',
        ],
      },
    },
    {
      listen: 'test',
      script: {
        type: 'text/javascript',
        exec: [
          "pm.test('Response time under 30s', function () {",
          '  pm.expect(pm.response.responseTime).to.be.below(30000);',
          '});',
          "if (!pm.variables.get('expectError')) {",
          "  pm.test('No unexpected 5xx', function () {",
          '    pm.expect(pm.response.code).to.be.below(500);',
          '  });',
          '}',
        ],
      },
    },
  ],
  item: [],
};

// --- 00 Health ---
collection.item.push(
  folder('00 - Health', 'Verify the server is up.', [
    req('Health Check', {
      method: 'GET',
      url: url('{{baseUrl}}/health', ['health']),
      description: 'No auth. Expect 200 and data.status=ok.',
      event: testScript([
        "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
        'const body = pm.response.json();',
        'assertSuccessEnvelope(body);',
        "pm.test('Health payload', function () {",
        "  pm.expect(body.message).to.eql('Service is healthy');",
        "  pm.expect(body.data.status).to.eql('ok');",
        '});',
      ]),
    }),
  ])
);

// --- 01 Google Login ---
collection.item.push(
  folder(
    '01 - Google Login',
    'Application login. Do not follow redirects. Paste googleLoginCode after browser consent.',
    [
      req('Start Google Login', {
        method: 'GET',
        noRedirect: true,
        url: url('{{baseUrl}}/api/v1/auth/google', [
          'api',
          'v1',
          'auth',
          'google',
        ]),
        description:
          'Returns 302 to Google. Captures googleLoginAuthorizationUrl + googleLoginState from Set-Cookie (preferred) or Location. Open the authorization URL in a browser.',
        event: testScript([
          "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
          "captureOAuthStart('accounts.google.com', 'googleLoginState', 'googleLoginAuthorizationUrl');",
          "pm.test('OAuth state cookie issued', function () {",
          "  pm.expect(extractCookieValue('cazz_oauth_state')).to.not.eql(null);",
          '});',
        ]),
      }),
      req('Complete Google Login', {
        method: 'GET',
        noRedirect: true,
        headers: oauthCookie('googleLoginState'),
        url: url(
          '{{baseUrl}}/api/v1/auth/google/callback?code={{googleLoginCode}}&state={{googleLoginState}}',
          ['api', 'v1', 'auth', 'google', 'callback'],
          [
            { key: 'code', value: '{{googleLoginCode}}' },
            { key: 'state', value: '{{googleLoginState}}' },
          ]
        ),
        description:
          'MANUAL: set googleLoginCode first. Expect 302 to frontend + Set-Cookie cazz_token.',
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('googleLoginCode')) {",
            "  throw new Error('Set googleLoginCode from the browser callback URL before running Complete Google Login.');",
            '}',
            "if (!pm.collectionVariables.get('googleLoginState')) {",
            "  throw new Error('Run Start Google Login first to capture googleLoginState.');",
            '}',
          ]),
          testScript([
            "pm.test('Redirects to frontend success', function () {",
            '  pm.response.to.have.status(302);',
            "  pm.expect(pm.response.headers.get('Location')).to.include('/auth/callback?success=true');",
            '});',
            "pm.test('JWT cookie issued securely', function () {",
            '  const token = captureAuthToken();',
            '  const setCookie = getSetCookies().toLowerCase();',
            "  pm.expect(setCookie).to.include('httponly');",
            "  pm.expect(setCookie).to.include('samesite=lax');",
            '});',
          ])
        ),
      }),
      req('Start Microsoft Login', {
        method: 'GET',
        noRedirect: true,
        url: url('{{baseUrl}}/api/v1/auth/microsoft', [
          'api',
          'v1',
          'auth',
          'microsoft',
        ]),
        description: 'Optional. Requires MICROSOFT_* env on server.',
        event: testScript([
          "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
          "captureOAuthStart('login.microsoftonline.com', 'microsoftLoginState', 'microsoftLoginAuthorizationUrl');",
        ]),
      }),
      req('Complete Microsoft Login', {
        method: 'GET',
        noRedirect: true,
        headers: oauthCookie('microsoftLoginState'),
        url: url(
          '{{baseUrl}}/api/v1/auth/microsoft/callback?code={{microsoftLoginCode}}&state={{microsoftLoginState}}',
          ['api', 'v1', 'auth', 'microsoft', 'callback'],
          [
            { key: 'code', value: '{{microsoftLoginCode}}' },
            { key: 'state', value: '{{microsoftLoginState}}' },
          ]
        ),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('microsoftLoginCode')) {",
            "  throw new Error('Set microsoftLoginCode before Complete Microsoft Login.');",
            '}',
          ]),
          testScript([
            "pm.test('Microsoft callback 302', function () { pm.response.to.have.status(302); });",
            'captureAuthToken();',
          ])
        ),
      }),
    ]
  )
);

// --- 02 Session ---
collection.item.push(
  folder('02 - Session', 'Authenticated session checks.', [
    req('Get Current User (Me)', {
      method: 'GET',
      headers: cookie(true),
      url: url('{{baseUrl}}/api/v1/auth/me', ['api', 'v1', 'auth', 'me']),
      event: events(
        preScript([
          "if (!pm.collectionVariables.get('sessionToken')) {",
          "  throw new Error('Missing sessionToken. Complete Google Login first.');",
          '}',
        ]),
        testScript([
          "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
          'const body = pm.response.json();',
          'assertSuccessEnvelope(body);',
          "pm.test('Me payload', function () {",
          "  pm.expect(body.message).to.eql('User fetched successfully');",
          '  pm.expect(body.data.user.id).to.satisfy(isObjectId);',
          "  pm.expect(body.data.user.email).to.include('@');",
          "  pm.expect(body.data.mailboxCount).to.be.a('number');",
          '});',
          "pm.collectionVariables.set('userId', body.data.user.id);",
        ])
      ),
    }),
    req('Get Me Without Token (401)', {
      method: 'GET',
      url: url('{{baseUrl}}/api/v1/auth/me', ['api', 'v1', 'auth', 'me']),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('Unauthorized', function () { pm.response.to.have.status(401); });",
        'assertErrorEnvelope(pm.response.json());',
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40101'); });",
      ]),
    }),
    req('Get Me Invalid Token (401)', {
      method: 'GET',
      headers: [
        { key: 'Cookie', value: 'cazz_token=invalid.jwt.token', type: 'text' },
      ],
      url: url('{{baseUrl}}/api/v1/auth/me', ['api', 'v1', 'auth', 'me']),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('Invalid token', function () { pm.response.to.have.status(401); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40102'); });",
      ]),
    }),
  ])
);

// --- 03 Connect Gmail ---
collection.item.push(
  folder(
    '03 - Connect Gmail Mailbox',
    'Requires sessionToken. Capture googleMailboxCode after browser consent.',
    [
      req('Start Gmail Mailbox Connect', {
        method: 'GET',
        noRedirect: true,
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes/google/connect', [
          'api',
          'v1',
          'mailboxes',
          'google',
          'connect',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken. Complete login first.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
            "captureOAuthStart('accounts.google.com', 'googleMailboxState', 'googleMailboxAuthorizationUrl');",
            "pm.test('Gmail scope requested', function () {",
            "  pm.expect(pm.collectionVariables.get('googleMailboxAuthorizationUrl')).to.include('gmail');",
            '});',
          ])
        ),
      }),
      req('Complete Gmail Mailbox Connect', {
        method: 'GET',
        noRedirect: true,
        headers: oauthCookie('googleMailboxState'),
        url: url(
          '{{baseUrl}}/api/v1/mailboxes/google/callback?code={{googleMailboxCode}}&state={{googleMailboxState}}',
          ['api', 'v1', 'mailboxes', 'google', 'callback'],
          [
            { key: 'code', value: '{{googleMailboxCode}}' },
            { key: 'state', value: '{{googleMailboxState}}' },
          ]
        ),
        description:
          'MANUAL: set googleMailboxCode. Captures mailboxId from Location.',
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('googleMailboxCode')) {",
            "  throw new Error('Set googleMailboxCode from the browser callback URL.');",
            '}',
            "if (!pm.collectionVariables.get('googleMailboxState')) {",
            "  throw new Error('Run Start Gmail Mailbox Connect first.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
            "const location = pm.response.headers.get('Location') || '';",
            'const mailboxMatch = location.match(/[?&]mailboxId=([^&]+)/);',
            "pm.test('Redirect identifies Google mailbox', function () {",
            "  pm.expect(location).to.include('connected=google');",
            '  pm.expect(mailboxMatch).to.not.eql(null);',
            '});',
            'if (mailboxMatch) {',
            "  pm.collectionVariables.set('mailboxId', decodeURIComponent(mailboxMatch[1]));",
            '}',
          ])
        ),
      }),
    ]
  )
);

// --- 04 Connect Outlook ---
collection.item.push(
  folder(
    '04 - Connect Outlook Mailbox (optional)',
    'Requires sessionToken and Microsoft OAuth env.',
    [
      req('Start Outlook Mailbox Connect', {
        method: 'GET',
        noRedirect: true,
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes/microsoft/connect', [
          'api',
          'v1',
          'mailboxes',
          'microsoft',
          'connect',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
            "captureOAuthStart('login.microsoftonline.com', 'microsoftMailboxState', 'microsoftMailboxAuthorizationUrl');",
          ])
        ),
      }),
      req('Complete Outlook Mailbox Connect', {
        method: 'GET',
        noRedirect: true,
        headers: oauthCookie('microsoftMailboxState'),
        url: url(
          '{{baseUrl}}/api/v1/mailboxes/microsoft/callback?code={{microsoftMailboxCode}}&state={{microsoftMailboxState}}',
          ['api', 'v1', 'mailboxes', 'microsoft', 'callback'],
          [
            { key: 'code', value: '{{microsoftMailboxCode}}' },
            { key: 'state', value: '{{microsoftMailboxState}}' },
          ]
        ),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('microsoftMailboxCode')) {",
            "  throw new Error('Set microsoftMailboxCode before Complete Outlook Mailbox Connect.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 302', function () { pm.response.to.have.status(302); });",
            "const location = pm.response.headers.get('Location') || '';",
            'const mailboxMatch = location.match(/[?&]mailboxId=([^&]+)/);',
            "pm.test('Redirect identifies Microsoft mailbox', function () {",
            "  pm.expect(location).to.include('connected=microsoft');",
            '  pm.expect(mailboxMatch).to.not.eql(null);',
            '});',
            'if (mailboxMatch) {',
            "  pm.collectionVariables.set('mailboxId', decodeURIComponent(mailboxMatch[1]));",
            '}',
          ])
        ),
      }),
    ]
  )
);

// --- 05 List Mailboxes ---
collection.item.push(
  folder(
    '05 - List Mailboxes',
    'Refresh mailboxId. Do not disconnect here.',
    [
      req('List Connected Mailboxes', {
        method: 'GET',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes', [
          'api',
          'v1',
          'mailboxes',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.test('Safe mailbox list', function () {",
            "  pm.expect(body.message).to.eql('Connected accounts fetched successfully');",
            "  pm.expect(body.data).to.be.an('array');",
            '  const serialized = JSON.stringify(body);',
            "  pm.expect(serialized).to.not.include('encryptedAccessToken');",
            "  pm.expect(serialized).to.not.include('encryptedRefreshToken');",
            '});',
            'if (body.data.length > 0) {',
            "  const google = body.data.find(function (m) { return m.provider === 'google'; });",
            '  const chosen = google || body.data[0];',
            "  pm.collectionVariables.set('mailboxId', chosen.id);",
            "  pm.test('Mailbox shape', function () {",
            '    pm.expect(chosen.id).to.satisfy(isObjectId);',
            "    pm.expect(chosen.status).to.eql('active');",
            "    pm.expect(chosen.syncState).to.be.an('object');",
            '  });',
            '}',
          ])
        ),
      }),
    ]
  )
);

// --- 06 Sync ---
collection.item.push(
  folder(
    '06 - Email Sync',
    'Start sync then re-send Get Sync Status until completed/failed.',
    [
      req('Start Mailbox Sync', {
        method: 'POST',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes/{{mailboxId}}/sync', [
          'api',
          'v1',
          'mailboxes',
          '{{mailboxId}}',
          'sync',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken.');",
            '}',
            "if (!pm.collectionVariables.get('mailboxId')) {",
            "  throw new Error('Missing mailboxId. Connect a mailbox or run List Connected Mailboxes.');",
            '}',
          ]),
          testScript([
            "pm.test('Accepted 202', function () { pm.response.to.have.status(202); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.test('Sync start payload', function () {",
            "  pm.expect(body.message).to.eql('Mailbox sync started');",
            '  pm.expect(body.data.syncJobId).to.satisfy(isObjectId);',
            "  pm.expect(['queued', 'running']).to.include(body.data.status);",
            '});',
            "pm.collectionVariables.set('syncJobId', body.data.syncJobId);",
          ])
        ),
      }),
      req('Get Sync Status', {
        method: 'GET',
        headers: cookie(true),
        url: url(
          '{{baseUrl}}/api/v1/mailboxes/{{mailboxId}}/sync-status',
          [
            'api',
            'v1',
            'mailboxes',
            '{{mailboxId}}',
            'sync-status',
          ]
        ),
        description:
          'Poll every 2–3s until status is completed or failed. Re-send this request manually.',
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('mailboxId')) {",
            "  throw new Error('Missing mailboxId.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.test('Sync status payload', function () {",
            "  pm.expect(body.message).to.eql('Sync status fetched successfully');",
            "  pm.expect(body.data).to.include.keys('status', 'totalEmails', 'syncedEmails');",
            "  pm.expect(['queued', 'running', 'completed', 'failed', 'idle', 'cancelled']).to.include(body.data.status);",
            "  pm.expect(body.data.totalEmails).to.be.a('number').and.at.least(1);",
            "  pm.expect(body.data.syncedEmails).to.be.a('number').and.at.least(0);",
            '});',
            'if (body.data.syncJobId) {',
            "  pm.collectionVariables.set('syncJobId', body.data.syncJobId);",
            '}',
            "if (body.data.status === 'queued' || body.data.status === 'running') {",
            "  console.log('Sync still in progress (' + body.data.status + '). Re-send Get Sync Status.');",
            '}',
            "if (body.data.status === 'failed' && body.data.error) {",
            "  console.warn('Sync failed:', body.data.error);",
            '}',
          ])
        ),
      }),
      req('Start Sync Concurrent Conflict', {
        method: 'POST',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes/{{mailboxId}}/sync', [
          'api',
          'v1',
          'mailboxes',
          '{{mailboxId}}',
          'sync',
        ]),
        description:
          'Send immediately after Start Mailbox Sync while still running.',
        event: testScript([
          "pm.variables.set('expectError', '1');",
          "pm.test('409 while running or 202 if prior finished', function () {",
          '  pm.expect([202, 409]).to.include(pm.response.code);',
          '});',
          'if (pm.response.code === 409) {',
          '  assertErrorEnvelope(pm.response.json());',
          "  pm.test('Conflict code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40904'); });",
          '}',
        ]),
      }),
    ]
  )
);

// --- 07 Threads ---
collection.item.push(
  folder(
    '07 - Threads (Inbox)',
    'Requires completed sync so threads exist.',
    [
      req('List Threads', {
        method: 'GET',
        headers: cookie(true),
        url: url(
          '{{baseUrl}}/api/v1/threads?page=1&limit=20&mailboxId={{mailboxId}}',
          ['api', 'v1', 'threads'],
          [
            { key: 'page', value: '1' },
            { key: 'limit', value: '20' },
            { key: 'mailboxId', value: '{{mailboxId}}' },
          ]
        ),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.expect(body.message).to.eql('Threads fetched successfully');",
            'assertPaginated(body.data);',
            'if (body.data.items.length === 0) {',
            "  console.warn('No threads yet. Wait for sync completed and re-run List Threads.');",
            '} else {',
            '  const t = body.data.items[0];',
            "  pm.test('Thread item shape', function () {",
            '    pm.expect(t.id).to.satisfy(isObjectId);',
            '    pm.expect(t.mailboxId).to.satisfy(isObjectId);',
            "    pm.expect(t.conversationId).to.be.a('string').and.not.empty;",
            "    pm.expect(t.latestSender.address).to.include('@');",
            "    pm.expect(t.messageCount).to.be.at.least(1);",
            '  });',
            "  pm.collectionVariables.set('threadId', t.id);",
            '}',
          ])
        ),
      }),
      req('Get Thread', {
        method: 'GET',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/threads/{{threadId}}', [
          'api',
          'v1',
          'threads',
          '{{threadId}}',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('threadId')) {",
            "  throw new Error('Missing threadId. Run List Threads after sync completes.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.test('Thread detail', function () {",
            "  pm.expect(body.message).to.eql('Thread fetched successfully');",
            "  pm.expect(body.data.id).to.eql(pm.collectionVariables.get('threadId'));",
            "  pm.expect(body.data).to.include.keys('latestSubject', 'latestSnippet', 'messageCount', 'unreadCount');",
            '});',
          ])
        ),
      }),
      req('List Thread Messages', {
        method: 'GET',
        headers: cookie(true),
        url: url(
          '{{baseUrl}}/api/v1/threads/{{threadId}}/messages?page=1&limit=50',
          ['api', 'v1', 'threads', '{{threadId}}', 'messages'],
          [
            { key: 'page', value: '1' },
            { key: 'limit', value: '50' },
          ]
        ),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('threadId')) {",
            "  throw new Error('Missing threadId.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            "pm.expect(body.message).to.eql('Thread messages fetched successfully');",
            'assertPaginated(body.data);',
            'if (body.data.items.length > 0) {',
            '  const m = body.data.items[0];',
            "  pm.test('Message row has no body', function () {",
            '    pm.expect(m.id).to.satisfy(isObjectId);',
            "    pm.expect(m.bodyHtml).to.eql(undefined);",
            "    pm.expect(m.bodyText).to.eql(undefined);",
            '  });',
            "  pm.collectionVariables.set('emailId', m.id);",
            '}',
          ])
        ),
      }),
    ]
  )
);

// --- 08 Email Detail ---
collection.item.push(
  folder(
    '08 - Email Detail',
    'Lazy body fetch may take several seconds on first open.',
    [
      req('Get Email Detail (Lazy Body)', {
        method: 'GET',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/emails/{{emailId}}', [
          'api',
          'v1',
          'emails',
          '{{emailId}}',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('emailId')) {",
            "  throw new Error('Missing emailId. Run List Thread Messages first.');",
            '}',
          ]),
          testScript([
            "pm.test('Status 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            'assertSuccessEnvelope(body);',
            "pm.test('Email detail with cached body', function () {",
            "  pm.expect(body.message).to.eql('Email details fetched successfully');",
            "  pm.expect(body.data.id).to.eql(pm.collectionVariables.get('emailId'));",
            "  pm.expect(body.data.bodyFetchedAt).to.be.a('string');",
            "  pm.expect(body.data.attachments).to.be.an('array');",
            '  pm.expect(body.data.bodyHtml || body.data.bodyText).to.be.ok;',
            '});',
          ])
        ),
      }),
      req('Get Email Detail Cached (Second Call)', {
        method: 'GET',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/emails/{{emailId}}', [
          'api',
          'v1',
          'emails',
          '{{emailId}}',
        ]),
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('emailId')) {",
            "  throw new Error('Missing emailId.');",
            '}',
          ]),
          testScript([
            "pm.test('Cached 200', function () { pm.response.to.have.status(200); });",
            "pm.test('Still has bodyFetchedAt', function () {",
            "  pm.expect(pm.response.json().data.bodyFetchedAt).to.be.a('string');",
            '});',
          ])
        ),
      }),
    ]
  )
);

// --- 09 Negatives ---
collection.item.push(
  folder('09 - Negative Cases', 'Validation and ownership edge cases.', [
    req('Sync Unowned Mailbox (404)', {
      method: 'POST',
      headers: cookie(true),
      url: url(
        '{{baseUrl}}/api/v1/mailboxes/000000000000000000000000/sync',
        [
          'api',
          'v1',
          'mailboxes',
          '000000000000000000000000',
          'sync',
        ]
      ),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('404', function () { pm.response.to.have.status(404); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40401'); });",
      ]),
    }),
    req('Sync Invalid Mailbox ID (400)', {
      method: 'POST',
      headers: cookie(true),
      url: url('{{baseUrl}}/api/v1/mailboxes/not-a-valid-id/sync', [
        'api',
        'v1',
        'mailboxes',
        'not-a-valid-id',
        'sync',
      ]),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('400', function () { pm.response.to.have.status(400); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40002'); });",
      ]),
    }),
    req('Unknown Thread (404)', {
      method: 'GET',
      headers: cookie(true),
      url: url(
        '{{baseUrl}}/api/v1/threads/000000000000000000000000',
        ['api', 'v1', 'threads', '000000000000000000000000']
      ),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('404', function () { pm.response.to.have.status(404); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40402'); });",
      ]),
    }),
    req('Unknown Email (404)', {
      method: 'GET',
      headers: cookie(true),
      url: url(
        '{{baseUrl}}/api/v1/emails/000000000000000000000000',
        ['api', 'v1', 'emails', '000000000000000000000000']
      ),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('404', function () { pm.response.to.have.status(404); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40403'); });",
      ]),
    }),
    req('Invalid Thread Pagination (400)', {
      method: 'GET',
      headers: cookie(true),
      url: url('{{baseUrl}}/api/v1/threads?page=0&limit=200', [
        'api',
        'v1',
        'threads',
      ], [
        { key: 'page', value: '0' },
        { key: 'limit', value: '200' },
      ]),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('400', function () { pm.response.to.have.status(400); });",
      ]),
    }),
    req('Unknown Route (404)', {
      method: 'GET',
      url: url('{{baseUrl}}/api/v1/does-not-exist', [
        'api',
        'v1',
        'does-not-exist',
      ]),
      event: testScript([
        "pm.variables.set('expectError', '1');",
        "pm.test('404', function () { pm.response.to.have.status(404); });",
        "pm.test('Code', function () { pm.expect(pm.response.json().code).to.eql('CAZZ-40400'); });",
      ]),
    }),
  ])
);

// --- 10 Cleanup ---
collection.item.push(
  folder(
    '10 - Cleanup (optional / destructive)',
    'Run last only when you intend to disconnect the mailbox and clear the session.',
    [
      req('Disconnect Mailbox', {
        method: 'DELETE',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/mailboxes/{{mailboxId}}', [
          'api',
          'v1',
          'mailboxes',
          '{{mailboxId}}',
        ]),
        description:
          'DESTRUCTIVE: deletes connected_account. Do not run before sync/inbox tests.',
        event: events(
          preScript([
            "if (!pm.collectionVariables.get('mailboxId')) {",
            "  throw new Error('Missing mailboxId.');",
            '}',
            "if (!pm.collectionVariables.get('sessionToken')) {",
            "  throw new Error('Missing sessionToken.');",
            '}',
          ]),
          testScript([
            "pm.test('Disconnect 200', function () { pm.response.to.have.status(200); });",
            'const body = pm.response.json();',
            "pm.expect(body.message).to.eql('Connected account disconnected successfully');",
            "pm.expect(body.data).to.eql(null);",
          ])
        ),
      }),
      req('Logout', {
        method: 'POST',
        headers: cookie(true),
        url: url('{{baseUrl}}/api/v1/auth/logout', [
          'api',
          'v1',
          'auth',
          'logout',
        ]),
        event: testScript([
          "pm.test('Logout 200', function () { pm.response.to.have.status(200); });",
          'assertSuccessEnvelope(pm.response.json());',
          "pm.test('Message', function () {",
          "  pm.expect(pm.response.json().message).to.eql('Logout successful');",
          '});',
          "pm.collectionVariables.unset('sessionToken');",
        ]),
      }),
      req('Verify Logged Out', {
        method: 'GET',
        headers: [
          {
            key: 'Cookie',
            value: 'cazz_token={{sessionToken}}',
            type: 'text',
          },
        ],
        url: url('{{baseUrl}}/api/v1/auth/me', ['api', 'v1', 'auth', 'me']),
        event: testScript([
          "pm.variables.set('expectError', '1');",
          "pm.test('Me rejected after logout', function () {",
          '  pm.expect([401]).to.include(pm.response.code);',
          '});',
        ]),
      }),
    ]
  )
);

const outPath = path.join(
  __dirname,
  '..',
  'CAZZ_Email_Service.postman_collection.json'
);
fs.writeFileSync(outPath, JSON.stringify(collection, null, 2));

const requestCount = collection.item.reduce((n, f) => n + f.item.length, 0);
const oauthNoFollow = [];
function walk(items, folderName) {
  for (const it of items) {
    if (it.item) walk(it.item, it.name);
    else if (it.protocolProfileBehavior?.followRedirects === false) {
      oauthNoFollow.push((folderName || '') + ' / ' + it.name);
    }
  }
}
walk(collection.item);

console.log('Wrote', outPath);
console.log('Folders:', collection.item.length);
console.log('Requests:', requestCount);
console.log('followRedirects:false count:', oauthNoFollow.length);
oauthNoFollow.forEach((n) => console.log(' -', n));
