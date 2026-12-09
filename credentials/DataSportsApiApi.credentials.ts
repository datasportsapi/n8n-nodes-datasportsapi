import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

import { SITE } from '../nodes/DataSportsApi/operations.generated';

export class DataSportsApiApi implements ICredentialType {
	name = 'dataSportsApiApi';

	displayName = `${SITE.name} API`;

	icon: Icon = { light: 'file:../nodes/DataSportsApi/datasportsapi.svg', dark: 'file:../nodes/DataSportsApi/datasportsapi.svg' };

	// ?ref=n8n: the site records where a sign-up came from (admin → Kullanıcılar → Kayıt kaynakları).
	documentationUrl = `${SITE.url}/docs/?ref=n8n`;

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: `A secret key from your dashboard; it begins with ${SITE.keyPrefix}. No account yet? <a href="${SITE.url}/signup/?ref=n8n" target="_blank">Sign up</a> for a 3-day trial.`,
		},
		{
			displayName: 'Webhook Signing Secret',
			name: 'signingSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'Only for the trigger node. The dashboard shows it once, when you add your webhook endpoint or rotate its secret.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// The sports list: one request on any plan, the trial included.
	test: ICredentialTestRequest = {
		request: {
			baseURL: SITE.apiBase,
			url: '/v2/sports',
		},
	};
}
