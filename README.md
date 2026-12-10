# n8n-nodes-datasportsapi

Two [n8n](https://n8n.io/) nodes for [DataSportsAPI](https://datasportsapi.com/?ref=n8n),
the sports data API with one JSON shape for 25 sports:

- **DataSportsAPI**: reads the API. Pick a resource (Fixtures, Teams, Players,
  Leagues, Live Scores, Odds and the rest) and an operation, and the node returns
  the answer. Every read endpoint of the `/v2` API is here. The node also works as a tool for n8n's AI Agent.
- **DataSportsAPI Trigger**: starts a workflow when a live match event reaches
  your webhook: a score change, a status change (kick-off, half time, full
  time), match events or lineups.

## Install

In n8n, open **Settings → Community nodes → Install**, enter
`n8n-nodes-datasportsapi` and confirm. Self-hosted n8n with the command line:
`npm install n8n-nodes-datasportsapi` in your n8n folder, then restart n8n.

## Credentials

1. Sign up at [datasportsapi.com](https://datasportsapi.com/signup/?ref=n8n). Every plan
   starts with a 3-day free trial (100 requests in total, no card).
2. Copy a secret API key from your dashboard (it begins with `sk_live_`).
3. In n8n, add a **DataSportsAPI API** credential and paste the key. n8n checks
   it with one request to the sports list.

The **Webhook Signing Secret** field is only for the trigger (below).

## The action node

- **Resource** follows the groups of the [API docs](https://datasportsapi.com/docs/?ref=n8n);
  **Operation** is one endpoint. Ids in the path (a fixture, a team, a league)
  and required filters (a date, a season) are fields of their own; every optional
  filter is under **Additional Fields**.
- **Simplify** (on by default) returns only the answer's `data`: a list becomes
  one n8n item per entry. Turn it off to keep the whole answer, including `meta`
  with the paging details (`page`, `hasNextPage`).
- Lists come one page at a time: set **Page** under Additional Fields, or loop
  while `meta.hasNextPage` is true.
- Some endpoints need a higher plan; the operation's description says which.
  A call your plan does not include, or one over your rate limit, answers with
  an error status (402, 403 or 429), which shows up as the node's error.

## The trigger node

Webhooks come with the Business and Enterprise plans (one endpoint per account).

1. Add the **DataSportsAPI Trigger** node and select your credential.
2. Copy the node's **Production URL** (or the Test URL while you build the
   workflow).
3. In your dashboard, open **Webhooks**, add the endpoint with that address and
   choose the events and filters (sport, league, fixture ids).
4. The dashboard shows the endpoint's signing secret once: paste it into the
   credential's **Webhook Signing Secret**.
5. Press the dashboard's test button: a `ping` event arrives in n8n.

Every delivery is signed. The node checks the `DSA-Signature` header against the
secret and turns away (401) any request that fails the check or is more than
five minutes old. **Events** in the node narrows what starts the workflow; the
dashboard's filters apply first.

Deliveries can arrive out of order and, after a retry, more than once: sort by
`createdAt` and drop an event `id` you have already handled (n8n's Remove
Duplicates node does this).

Each item is the event as sent:

```json
{
  "id": "evt_8a1f…",
  "type": "fixture.score",
  "createdAt": "2026-11-01T16:46:46.208Z",
  "data": { "fixtureId": 211521, "sport": "football", "leagueId": 195828,
            "changes": { "homeScore": { "current": 1 } } }
}
```

## Links

- Docs: https://datasportsapi.com/docs/?ref=n8n
- Webhooks: https://datasportsapi.com/docs/webhooks/?ref=n8n
- Plans: https://datasportsapi.com/pricing/?ref=n8n
- Support: https://datasportsapi.com/contact/?ref=n8n

## License

MIT
