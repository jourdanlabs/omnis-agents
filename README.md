# BIFROST-lite

A tiny, provider-agnostic guard that keeps an LLM agent from stating things it
can't stand behind. One file, zero dependencies, bring your own model.

It uses only public techniques — self-critique (reflection) plus a few obvious
over-confidence "smell" checks. It is **not** deterministic, receipted, or
semantically grounded; that's the full product. This is the commodity floor:
*don't lie confidently*, and little more. Wrap anything with it without hauling
a whole engine along.

## Use

```js
import { guard } from "./bifrost-lite.mjs";

// `complete(system, user) => string` — any model you like.
const complete = async (system, user) => {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini", messages: [
      { role: "system", content: system }, { role: "user", content: user }] })
  });
  return (await r.json()).choices[0].message.content;
};

const draft = await complete("You are helpful.", userQuestion);
const result = await guard({ question: userQuestion, draft, complete });
// result: { ok, text, flags, changed }
console.log(result.text); // the honest answer
```

## Modes

- `mode: "screen"` — surface checks only, no model call (fast, free, offline).
  Returns flags without revising.
- `mode: "reflect"` (default) — when the surface checks smell something, spend
  one model call to have the model pull back anything it can't support. A clean
  draft passes untouched and costs nothing.

## What it catches

Over-confident phrasing next to a checkable specific ("definitely 1,083 feet"),
precise claims with no hedging, and "I can't verify… but definitely X"
self-contradictions. Then the reflection pass rewrites unsupported claims into
honest uncertainty — without inventing new facts or gutting good content.

## What it is not

Not the deterministic verification engine, not receipts, not a proof. A soft
floor for honesty, meant to be read, copied, and dropped anywhere.
