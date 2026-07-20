// BIFROST-lite — a small, provider-agnostic guard that keeps an LLM agent from
// stating things it can't stand behind. It uses only well-known, public
// techniques (self-critique / reflection, plus a few obvious "smell" checks)
// so this whole file can be read by anyone without revealing any proprietary
// verification engine. It is deliberately NOT deterministic, NOT receipted, and
// NOT semantically grounded — those live in the full product. This is the
// commodity floor: "don't lie confidently," and little more.
//
// Zero dependencies. Bring your own model via a `complete(system, user)` fn.

// ── Generic surface checks (no external calls) ────────────────────────────
// These flag classic over-confidence patterns. They are intentionally simple
// and obvious — none of this is secret; it's the stuff any careful prompt
// engineer would spot. Flags are advisory; the reflection pass does the work.

const OVERCONFIDENT = /\b(definitely|certainly|guaranteed|without a doubt|100%\s*(sure|certain)|i'?m (?:absolutely )?(?:sure|certain|positive)|there is no doubt|undoubtedly)\b/gi;
const HEDGES = /\b(may|might|likely|possibly|probably|appears?|seems?|i think|i believe|to my knowledge|as far as i know|i'?m not (?:sure|certain)|reportedly|approximately|around|roughly|estimated)\b/i;
const KNOWLEDGE_LIMIT = /\b(i (?:don'?t|do not|cannot|can'?t) (?:have (?:access|real[- ]?time)|browse|verify|confirm|look up)|i (?:don'?t|do not) know)\b/i;
// A "specific" claim: a precise number, a year, a URL, or an academic-looking
// citation — the surfaces where fabrication most often hides.
const SPECIFIC = /(\bhttps?:\/\/\S+|\b\d{4}\b|\b\d+(?:\.\d+)?\s?%|\b\d{1,3}(?:,\d{3})+\b|\([A-Z][a-z]+(?:\s+et al\.?)?,?\s*\d{4}\)|\b(?:doi|isbn)[:\s])/i;

export function screen(text) {
  const flags = [];
  const t = String(text ?? "");
  if (!t.trim()) { flags.push({ type: "empty", note: "no answer produced" }); return flags; }

  // Over-confident phrasing sitting next to a checkable specific.
  let m;
  const rx = new RegExp(OVERCONFIDENT.source, "gi");
  while ((m = rx.exec(t))) {
    const window = t.slice(Math.max(0, m.index - 120), m.index + 160);
    if (SPECIFIC.test(window)) {
      flags.push({ type: "overconfident_specific", span: m[0], note: "certainty asserted around a checkable detail" });
    }
  }
  // Specifics with no hedging anywhere — precise-sounding but unqualified.
  if (SPECIFIC.test(t) && !HEDGES.test(t)) {
    flags.push({ type: "unhedged_specific", note: "precise claim(s) stated with no uncertainty language" });
  }
  // Says it can't verify, then asserts anyway (self-contradiction of limits).
  if (KNOWLEDGE_LIMIT.test(t) && OVERCONFIDENT.test(t)) {
    flags.push({ type: "limit_contradiction", note: "claims a knowledge limit yet speaks with certainty" });
  }
  return flags;
}

// ── Reflection pass (one model call) ──────────────────────────────────────
// The real anti-lying power, and also entirely public technique: ask the model
// to review its own draft and pull back anything it can't support. No engine
// internals, no scoring rubric — just disciplined self-critique.

const REFLECT_SYSTEM =
  "You are a careful reviewer of your own draft answer. Your only job is to make it honest.";

function reflectPrompt(question, draft) {
  return [
    "Here is a user question and a draft answer.",
    "",
    `QUESTION:\n${question}`,
    "",
    `DRAFT ANSWER:\n${draft}`,
    "",
    "Revise the draft so it never states anything you cannot stand behind:",
    "- For any claim you are not confident is true, either remove it or rewrite it to show honest uncertainty (\"I'm not certain, but...\").",
    "- Do NOT invent new facts, citations, numbers, or URLs.",
    "- Do NOT strip out correct, well-supported content or helpfulness.",
    "- If the honest answer is that you don't know, say that plainly and stop.",
    "Return ONLY the revised answer, with no preamble or explanation."
  ].join("\n");
}

export async function reflect({ question, draft, complete }) {
  if (typeof complete !== "function") throw new Error("reflect needs a complete(system, user) function");
  const revised = await complete(REFLECT_SYSTEM, reflectPrompt(question ?? "", draft ?? ""));
  return String(revised ?? "").trim();
}

// ── The guard ─────────────────────────────────────────────────────────────
// mode: "screen"  → surface checks only, no model call (fast, free, offline)
//       "reflect" → also run the self-critique revision (needs `complete`)
// Returns { ok, text, flags, changed }. `ok` means nothing tripped the surface
// checks after any revision — a soft signal, not a proof.

export async function guard({ question, draft, complete, mode = "reflect" } = {}) {
  const initialFlags = screen(draft);
  let text = String(draft ?? "");
  let changed = false;

  if (mode === "reflect" && typeof complete === "function") {
    // Only spend a model call when the surface checks smelled something, OR
    // when the caller always wants a pass. Default: reflect when flags exist.
    if (initialFlags.length > 0) {
      const revised = await reflect({ question, draft: text, complete });
      if (revised && revised !== text) { text = revised; changed = true; }
    }
  }

  const flags = changed ? screen(text) : initialFlags;
  return { ok: flags.length === 0, text, flags, changed };
}

export default guard;
