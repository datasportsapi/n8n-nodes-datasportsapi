import {
	NodeConnectionTypes,
	type IHookFunctions,
	type IDataObject,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
} from 'n8n-workflow';

import { SITE } from '../DataSportsApi/operations.generated';
import { verifySignature } from './signature';

// The webhook trigger. An account has one webhook endpoint, set by hand in the
// dashboard's Webhooks tab (there is no API to register it): the user pastes this
// node's Production URL there. Every delivery is signed (DSA-Signature); a
// delivery that fails the check gets 401 and starts nothing.
export class DataSportsApiTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: `${SITE.name} Trigger`,
		name: 'dataSportsApiTrigger',
		icon: { light: 'file:datasportsapi.svg', dark: 'file:datasportsapi.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{($parameter["events"] || []).join(", ") || "All events"}}',
		description: 'Starts the workflow when a live match event arrives by webhook',
		defaults: { name: `${SITE.name} Trigger` },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'dataSportsApiApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'Paste this node’s Production URL into the Webhooks tab of your dashboard and pick the events there, then copy the signing secret it shows into the credential. Webhooks come with the Business and Enterprise plans.',
				name: 'setupNotice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: [
					{
						name: 'Fixture Events',
						value: 'fixture.events',
						description: 'Match events added, corrected or removed (only for fixtures named in the endpoint’s fixture IDs)',
					},
					{
						name: 'Fixture Lineups',
						value: 'fixture.lineups',
						description: 'Lineups from about 90 minutes before kick-off (only for fixtures named in the endpoint’s fixture IDs)',
					},
					{
						name: 'Fixture Score',
						value: 'fixture.score',
						description: 'One side’s score changed',
					},
					{
						name: 'Fixture Status',
						value: 'fixture.status',
						description: 'Kick-off, a new period or break, full time, a postponement or a cancellation',
					},
					{
						name: 'Ping',
						value: 'ping',
						description: 'The test delivery the dashboard sends when you press its test button',
					},
				],
				default: [],
				description:
					'Which event types start the workflow; leave empty for all of them. The filters set in the dashboard apply first.',
			},
		],
	};

	// The endpoint is registered by hand in the dashboard (no API exists for it),
	// so there is nothing to create or delete on our side: report it as present.
	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				return true;
			},
			async create(this: IHookFunctions): Promise<boolean> {
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const res = this.getResponseObject();
		const answer = (status: number, body: IDataObject): IWebhookResponseData => {
			res.status(status).json(body);
			return { noWebhookResponse: true };
		};

		const credentials = await this.getCredentials('dataSportsApiApi');
		const secret = String(credentials.signingSecret ?? '');
		if (!secret) return answer(401, { error: 'No webhook signing secret in the n8n credential' });

		// The signature covers the bytes as sent; n8n keeps them as rawBody.
		const raw = (req as unknown as { rawBody?: Buffer }).rawBody;
		const rawBody = raw ? raw.toString('utf8') : JSON.stringify(req.body ?? {});
		const headers = this.getHeaderData() as IDataObject;
		const signature = typeof headers['dsa-signature'] === 'string' ? headers['dsa-signature'] : undefined;
		if (!verifySignature(signature, rawBody, secret, Math.floor(Date.now() / 1000))) {
			return answer(401, { error: 'Signature check failed' });
		}

		const event = (this.getBodyData() ?? {}) as IDataObject;
		const type = String(event.type ?? headers['dsa-event'] ?? '');
		const wanted = this.getNodeParameter('events', []) as string[];
		if (wanted.length && !wanted.includes(type)) {
			// Taken, so it is not retried, but it starts nothing.
			return answer(200, { received: true, ignored: type });
		}

		return { workflowData: [this.helpers.returnJsonArray(event)] };
	}
}
