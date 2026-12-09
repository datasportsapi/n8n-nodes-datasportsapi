import { createHmac, timingSafeEqual } from 'node:crypto';

/** How old a delivery's timestamp may be before it is turned away. */
export const MAX_AGE_SECONDS = 300;

/**
 * Checks the signature header of a webhook delivery: `t=<unix seconds>,v1=<hex>`,
 * where v1 is the HMAC-SHA256 of `<t>.<raw body>` keyed with the endpoint's
 * signing secret. True only when one v1 matches (compared in constant time) and
 * t is no more than MAX_AGE_SECONDS away from `nowSeconds`.
 */
export function verifySignature(
	header: string | undefined,
	rawBody: string,
	secret: string,
	nowSeconds: number,
): boolean {
	if (!header || !secret) return false;
	let t = '';
	const candidates: string[] = [];
	for (const part of header.split(',')) {
		const i = part.indexOf('=');
		if (i < 0) continue;
		const key = part.slice(0, i).trim();
		const value = part.slice(i + 1).trim();
		if (key === 't') t = value;
		else if (key === 'v1') candidates.push(value);
	}
	if (!/^\d+$/.test(t) || !candidates.length) return false;
	if (Math.abs(nowSeconds - Number(t)) > MAX_AGE_SECONDS) return false;

	const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex'), 'utf8');
	let ok = false;
	for (const c of candidates) {
		const given = Buffer.from(c.toLowerCase(), 'utf8');
		if (given.length === expected.length && timingSafeEqual(given, expected)) ok = true;
	}
	return ok;
}
