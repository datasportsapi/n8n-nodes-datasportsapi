// Offline checks: the webhook signature rule (docs → Webhooks → event) and the
// trigger's answers to a good, a forged and a filtered delivery. `npm test` after build.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { verifySignature } = require('./dist/nodes/DataSportsApiTrigger/signature.js');
const { DataSportsApiTrigger } = require('./dist/nodes/DataSportsApiTrigger/DataSportsApiTrigger.node.js');

const secret = 'whsec_test_only';
const now = 1793551606;
const body = JSON.stringify({ id: 'evt_1', type: 'fixture.score', createdAt: '2026-12-09T12:00:00Z', data: { fixtureId: 1 } });
const sign = (t, b = body, s = secret) => `t=${t},v1=${createHmac('sha256', s).update(`${t}.${b}`).digest('hex')}`;

assert.equal(verifySignature(sign(now), body, secret, now), true, 'good signature');
assert.equal(verifySignature(sign(now), body + ' ', secret, now), false, 'changed body');
assert.equal(verifySignature(sign(now, body, 'other'), body, secret, now), false, 'wrong secret');
assert.equal(verifySignature(sign(now - 301), body, secret, now), false, 'too old');
assert.equal(verifySignature(undefined, body, secret, now), false, 'no header');
assert.equal(verifySignature(`t=${now},v1=zz,` + sign(now).split(',')[1], body, secret, now), true, 'second v1 matches');

// The trigger end to end, with a stand-in for n8n's webhook context.
async function deliver(header, events = []) {
	const res = { code: 0, status(c) { this.code = c; return this; }, json() { return this; }, send() { return this; }, end() { return this; } };
	const ctx = {
		getRequestObject: () => ({ rawBody: Buffer.from(body), body: JSON.parse(body), headers: { 'dsa-signature': header } }),
		getResponseObject: () => res,
		getHeaderData: () => ({ 'dsa-signature': header }),
		getBodyData: () => JSON.parse(body),
		getCredentials: async () => ({ apiKey: 'x', webhookSecret: secret, signingSecret: secret }),
		getNodeParameter: (n, d) => (n === 'events' ? events : d),
		helpers: { returnJsonArray: (x) => [].concat(x).map((json) => ({ json })) },
	};
	const out = await new DataSportsApiTrigger().webhook.call(ctx);
	return { out, code: res.code };
}
const realNow = Date.now;
Date.now = () => now * 1000;
try {
	const good = await deliver(sign(now));
	assert.ok(good.out.workflowData?.[0]?.length === 1, 'good delivery starts the workflow');
	const forged = await deliver(sign(now, body, 'other'));
	assert.ok(!forged.out.workflowData && forged.code === 401, `forged delivery gets 401 (got ${forged.code})`);
	const filtered = await deliver(sign(now), ['fixture.status']);
	assert.ok(!filtered.out.workflowData && filtered.code !== 401, 'filtered event starts nothing and is not refused');
} finally {
	Date.now = realNow;
}
console.log('n8n: signature and trigger checks pass');
