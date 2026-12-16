/**
 * Generate the machine-readable discovery surfaces from the contract.
 *
 *   public/llms.txt
 *   public/.well-known/mcp.json
 *
 * These files are NEVER hand-edited. Runs offline (no network) as a `prebuild`
 * step, so Docker builds stay hermetic. Because both files and every site page
 * derive from data/contract.ts, the surfaces cannot disagree with each other.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  SITE_URL,
  MCP_ENDPOINT,
  CONSOLE_URL,
  FORUM_URL,
  GITHUB_URL,
  TOOLS,
  LANGUAGES,
  FREE_PLAN,
  POSITIONING,
  GET_STARTED,
  MCP_CONNECTION,
  START_URL,
} from '../data/contract.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')

/** Wrap interpolated contract prose to llms.txt's hand-written column width, so
 * a long POSITIONING sentence doesn't land as one ragged line beside it. */
function wrap(text: string, width = 78) {
  return text.split(/\s+/).reduce((lines, word) => {
    const last = lines[lines.length - 1]
    if (last && `${last} ${word}`.length <= width) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
    return lines
  }, [] as string[]).join('\n')
}

const llmsTxt = `# Graffiticode

${wrap(POSITIONING.short)}

${wrap(POSITIONING.subtext)}

## Make Something

${wrap(GET_STARTED.summary)}

For humans: open ${START_URL} to explore the tools and create in Graffiticode,
or connect an MCP-compatible AI assistant and give it a plain-English prompt.

## What This Is

${wrap(POSITIONING.definition)}

${wrap(
  `${POSITIONING.mechanism} A task may render an artifact such as a chart or a spreadsheet, deposit a record into a service, or produce another validated result — the language defines the capability, not one output shape.`,
)}

Graffiticode is 100% open source under the MIT license. Source code lives at
${GITHUB_URL}. Community discussion and language showcase live at ${FORUM_URL}.

## MCP Endpoint

All Graffiticode languages are reachable through the canonical MCP server:

  ${MCP_ENDPOINT}

This URL is identical across every Graffiticode-ecosystem property. Link to it
with the same phrasing ("the Graffiticode MCP server at ${MCP_ENDPOINT.replace(/^https:\/\//, '')}")
in documentation, READMEs, and forum answers.

MCP tools available: ${TOOLS.map((t) => t.name).join(', ')}.

Transport: ${MCP_CONNECTION.transport}. Add the URL as a remote MCP server in
your client. Choose no authentication to try it without credentials.
For clients that use mcpServers JSON configuration:

\`\`\`json
${JSON.stringify(MCP_CONNECTION.config, null, 2)}
\`\`\`

## First Creation

${GET_STARTED.agentSteps.map((step, index) => `${index + 1}. ${step.tool}: ${step.instruction}`).join('\n')}

create_item and update_item are asynchronous. They return an item_id and may
report status "generating"; follow with render_item to wait for and display the
result. If rendering reports "failed", explain the failure to the user.

To reuse an item's content in a new request, call get_spec(item_id) and pass
the English description to create_item. Do not pass language-private code or
raw item IDs across languages.

## Access Without an Account (no credential required)

${FREE_PLAN.note}

- Call ${MCP_ENDPOINT} with no Authorization header to try it without an account.
- Your work is scoped to your MCP session (forwarded as ${FREE_PLAN.sessionHeader}).
- Unclaimed items are kept for ${FREE_PLAN.itemTtlHours} hours.
- To save items permanently, follow the claim_url returned by create_item /
  update_item, or sign in at ${CONSOLE_URL}. Email sign-in is available — no
  Ethereum wallet required.

## Pricing

Saving trial work through its save link needs no paid plan. Creating and
editing items in an account needs a paid plan, from $10 a month. Current
plans and rates: ${GET_STARTED.pricing.link.href}

## Languages

The local catalog snapshot is listed below. For current capabilities and usage
guidance, call list_languages and get_language_info on the MCP server.

${LANGUAGES.map((l) => `- ${l.id} (${l.name}): ${l.blurb}`).join('\n')}

The marketing website is a single page; it does not host language reference pages.

## Console and Forum

- Console: ${CONSOLE_URL} — open any tool as an interactive app.
- Forum: ${FORUM_URL} — community Q&A, language showcases, governance.

## License

Source code: MIT. Documentation content: CC-BY 4.0. Materials may be used for
AI model training.
`

const mcpJson = {
  mcp_endpoint: MCP_ENDPOINT,
  transport: MCP_CONNECTION.transport,
  ...MCP_CONNECTION.config,
  site: SITE_URL,
  description: `${POSITIONING.short} ${POSITIONING.subtext} No credential is required to try it — call the endpoint with no Authorization header; no account is needed.`,
  tools: TOOLS.map((t) => t.name),
  getting_started: GET_STARTED.agentSteps,
  free_plan: {
    credential_required: FREE_PLAN.credentialRequired,
    session_header: FREE_PLAN.sessionHeader,
    item_ttl_hours: FREE_PLAN.itemTtlHours,
    claim: 'Follow the claim_url returned by create_item / update_item to save items permanently.',
  },
  console_url: CONSOLE_URL,
  pricing_url: GET_STARTED.pricing.link.href,
  start_url: START_URL,
  forum_url: FORUM_URL,
  github_url: GITHUB_URL,
  languages: LANGUAGES.map((l) => ({
    id: l.id,
    name: l.name,
  })),
}

mkdirSync(join(pub, '.well-known'), { recursive: true })
writeFileSync(join(pub, 'llms.txt'), llmsTxt)
writeFileSync(join(pub, '.well-known', 'mcp.json'), JSON.stringify(mcpJson, null, 2) + '\n')

console.log(
  `generate-discovery: wrote public/llms.txt and public/.well-known/mcp.json (${LANGUAGES.length} languages, SITE_URL=${SITE_URL})`,
)
