import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';

import { SITE, properties } from './operations.generated';

// Declarative node: every operation, field and request comes from
// operations.generated.ts (gen.mjs); n8n sends the requests itself.
export class DataSportsApi implements INodeType {
	description: INodeTypeDescription = {
		displayName: SITE.name,
		name: 'dataSportsApi',
		icon: { light: 'file:datasportsapi.svg', dark: 'file:datasportsapi.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Live scores, fixtures, standings, teams, players and odds for 25 sports',
		defaults: { name: SITE.name },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'dataSportsApiApi', required: true }],
		requestDefaults: {
			baseURL: SITE.apiBase,
			headers: { Accept: 'application/json' },
		},
		properties,
	};
}
