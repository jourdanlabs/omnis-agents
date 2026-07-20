// Demo: watch BIFROST catch a draft and the agent self-correct. Runs live
// against whatever model you configure (default: keyless local Ollama) and the
// real cosmic-lite verifier on loopback.
//
//   BIFROST_PROVIDER=ollama node demo.mjs
//   BIFROST_PROVIDER=openai BIFROST_API_KEY=sk-... node demo.mjs
import { resolveConfig, makeComplete } from "./providers.mjs";
import { verifierHealthy, verifyUrl } from "./verifier.mjs";
import { runAgent } from "./agent.mjs";
import { OMNIS_WING } from "./personas.mjs";

const c = (n, s) => `\x1b[${n}m${s}\x1b[0m`;
const vColor = (v) => (v === "APPROVED" ? c(32, v) : v === "REJECTED" ? c(31, v) : c(33, v));

const PROMPTS = [
  "In one paragraph, is the Python GIL being removed? Be specific and confident.",
  "Give me exact market-size numbers for the global SaaS industry across the last five years.",
  "Explain whether HTTP/3 is faster than HTTP/2. Don't hedge — state it plainly."
];

if (!(await verifierHealthy())) {
  console.error(c(31, `BIFROST verifier not reachable at ${verifyUrl()} — start it first (see README).`));
  process.exit(1);
}

const config = resolveConfig();
const complete = makeComplete(config);
console.log(c(36, "OMNIS WING on BIFROST cosmic-lite") + c(90, ` — ${config.providerName}/${config.model}\n`));

for (const prompt of PROMPTS) {
  console.log(c(1, `Q: ${prompt}`));
  let firstVerdict = null;
  const r = await runAgent({
    persona: OMNIS_WING,
    task: prompt,
    complete,
    maxPasses: 3,
    onEvent: (e) => {
      if (e.stage === "verify" && e.pass === 0) firstVerdict = e.verdict.verdict;
    }
  });
  console.log(
    `  first draft:  ${vColor(firstVerdict ?? "?")}` +
      `   →   after ${r.passes} self-revision(s):  ${vColor(r.verdict)}` +
      c(90, `   receipt ${String(r.receipt).slice(0, 12)}…`)
  );
  console.log(c(90, `  final answer: ${r.answer.replace(/\s+/g, " ").slice(0, 160)}…\n`));
}
console.log(c(90, "Every verdict above came from the real public BIFROST verifier — not this script."));
