#!/usr/bin/env node
// OMNISCLAW / OMNIS WING — open autonomous agents kept honest by the public
// BIFROST cosmic-lite verifier. Bring your own model; bring up the verifier first.
import { createInterface } from "node:readline/promises";
import { resolveConfig, makeComplete, PROVIDERS } from "./providers.mjs";
import { verifierHealthy, verifyUrl } from "./verifier.mjs";
import { runAgent } from "./agent.mjs";
import { PERSONAS } from "./personas.mjs";

const c = (n, s) => `\x1b[${n}m${s}\x1b[0m`;
const vColor = (v) => (v === "APPROVED" ? c(32, v) : v === "REJECTED" ? c(31, v) : c(33, v));

const argv = process.argv.slice(2);
const opts = {};
const positional = [];
for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === "--agent" || a === "-a") opts.agent = argv[++i];
  else if (a === "--provider" || a === "-p") opts.provider = argv[++i];
  else if (a === "--model" || a === "-m") opts.model = argv[++i];
  else if (a === "--passes") opts.passes = Number(argv[++i]);
  else if (a === "--reflect") opts.reflect = true;
  else if (a === "--show") opts.show = true;
  else if (a === "--help" || a === "-h") opts.help = true;
  else positional.push(a);
}

if (opts.help) {
  console.log(`OMNISCLAW / OMNIS WING — honest agents on BIFROST cosmic-lite

  node cli.mjs [question]                one-shot (omit for interactive REPL)
  -a, --agent   omnisclaw | wing         which agent (default: wing)
  -p, --provider ${Object.keys(PROVIDERS).join(" | ")}
  -m, --model   <model>                  override the model
      --passes  <n>                      max self-revisions (default 3)
      --reflect                          add a semantic self-critique pass
      --show                             show the honesty loop as it runs

  Config via env: BIFROST_PROVIDER, BIFROST_API_KEY, BIFROST_MODEL, BIFROST_BASE_URL,
  BIFROST_VERIFY_URL (default http://127.0.0.1:8787/verify)`);
  process.exit(0);
}

const agent = PERSONAS[(opts.agent ?? process.env.BIFROST_AGENT ?? "wing").toLowerCase()];
if (!agent) {
  console.error(`unknown agent — choose: ${Object.keys(PERSONAS).join(", ")}`);
  process.exit(1);
}

if (!(await verifierHealthy())) {
  console.error(c(31, `⚠ BIFROST verifier not reachable at ${verifyUrl()}`));
  console.error("Start it first:");
  console.error("  git clone https://github.com/jourdanlabs/bifrost && cd bifrost");
  console.error("  pnpm install && pnpm --filter @bifrost/cosmic-lite dev");
  process.exit(1);
}

let config;
try {
  config = resolveConfig(opts);
} catch (e) {
  console.error(c(31, String(e.message)));
  process.exit(1);
}
const complete = makeComplete(config);

async function ask(task) {
  const onEvent = opts.show
    ? (e) => {
        if (e.stage === "draft") console.log(c(90, "  · draft written"));
        if (e.stage === "revise") console.log(c(90, `  · revised (pass ${e.pass})`));
        if (e.stage === "verify")
          console.log(c(90, `  · BIFROST → `) + vColor(e.verdict.verdict) + c(90, `  ${e.verdict.reasons[0] ?? ""}`));
      }
    : undefined;
  const r = await runAgent({ persona: agent, task, complete, maxPasses: opts.passes ?? 3, reflect: opts.reflect, onEvent });
  console.log(`\n${r.answer}\n`);
  console.log(
    c(90, `${agent.name} · BIFROST `) +
      vColor(r.verdict) +
      c(90, ` · ${r.passes} revision(s) · receipt ${String(r.receipt).slice(0, 12)}…`)
  );
  if (!r.approved) console.log(c(33, `  (still ${r.verdict} after ${r.passes} passes — shown with its honest verdict, not hidden)`));
}

const oneShot = positional.join(" ").trim();
if (oneShot) {
  await ask(oneShot);
  process.exit(0);
}

console.log(c(36, `\n${agent.name}`) + c(90, ` — ${agent.tagline}`));
console.log(c(90, `model: ${config.providerName}/${config.model} · verifier: ${verifyUrl()} · type "exit" to quit`));
const rl = createInterface({ input: process.stdin, output: process.stdout });
for (;;) {
  const q = await rl.question(c(36, `\n${agent.name} › `));
  if (!q.trim()) continue;
  if (/^(exit|quit)$/i.test(q.trim())) break;
  try {
    await ask(q);
  } catch (e) {
    console.error(c(31, String(e.message)));
  }
}
rl.close();
