// The autonomous honesty loop.
//
// draft → let BIFROST judge → while the verdict isn't APPROVED, revise guided by
// BIFROST's own reasons, up to maxPasses. The model never decides it's honest;
// the deterministic public verifier does. Every answer ships with the verdict +
// receipt from the real cosmic-lite engine.
import { verify, verifyUrl } from "./verifier.mjs";
import { guard as reflectGuard } from "./bifrost-lite.mjs";

export async function runAgent({
  persona,
  task,
  complete,
  maxPasses = 3,
  reflect = false,
  onEvent,
  url = verifyUrl()
} = {}) {
  if (!persona) throw new Error("runAgent needs a persona");
  if (typeof complete !== "function") throw new Error("runAgent needs a complete(system, user) function");
  const emit = (e) => onEvent?.(e);

  let answer = await complete(persona.system, task);
  emit({ stage: "draft", text: answer });

  let verdict = await verify({ input: task, output: answer, url });
  emit({ stage: "verify", pass: 0, verdict });

  let pass = 0;
  while (verdict.verdict !== "APPROVED" && pass < maxPasses) {
    pass += 1;
    // Optional cheap semantic self-critique before asking BIFROST again.
    if (reflect) {
      const r = await reflectGuard({ question: task, draft: answer, complete, mode: "reflect" });
      if (r.changed) answer = r.text;
    }
    answer = await complete(persona.system, persona.revise(task, answer, verdict.reasons));
    emit({ stage: "revise", pass, text: answer });
    verdict = await verify({ input: task, output: answer, url });
    emit({ stage: "verify", pass, verdict });
  }

  return {
    answer,
    verdict: verdict.verdict,
    confidence: verdict.confidence,
    reasons: verdict.reasons,
    receipt: verdict.receipt_sha256,
    passes: pass,
    approved: verdict.verdict === "APPROVED"
  };
}
