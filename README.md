<h1 align="center">OMNISCLAW · OMNIS WING</h1>

<p align="center"><strong>Open autonomous agents that can't lie to your face.</strong></p>
<p align="center"><em>Kept honest by the real <a href="https://github.com/jourdanlabs/bifrost">BIFROST</a> verifier. Built by JourdanLabs.</em></p>

---

In Norse myth, Heimdall guards the Bifröst — the bridge — and sees every lie
coming. These two agents do the same thing to themselves: every answer they
write is judged by the public **BIFROST cosmic-lite** verifier before you see
it, and if it can't pass, the agent *revises itself* until it does — or ships
the honest verdict instead of pretending.

- **OMNISCLAW** — a careful agent for technical & operational work.
- **OMNIS WING** — a fast, plain-spoken conversational agent.

Same honesty spine. Bring your own model (OpenAI, xAI, Kimi, OpenRouter, Groq,
Together, Fireworks, or a keyless local Ollama).

## How it works

```
you ask ──▶ agent drafts ──▶ BIFROST verdict ──▶ APPROVED? ──▶ answer + receipt
                  ▲                                   │ no
                  └────────── revise (guided by ──────┘
                              BIFROST's own reasons)
```

The model never decides it's being honest. A **deterministic** verifier does —
the same six-engine pipeline (ASTRAL → METEOR → NEBULA → PULSAR → QUASAR →
AURORA) that ships in BIFROST, returning `APPROVED` / `LOW_CONFIDENCE` /
`REJECTED` in well under 150ms, with a `receipt_sha256` on every answer.

## Quick start

**1. Run the verifier** (once):

```bash
git clone https://github.com/jourdanlabs/bifrost && cd bifrost
pnpm install && pnpm --filter @bifrost/cosmic-lite dev   # listens on 127.0.0.1:8787
```

**2. Run an agent:**

```bash
# keyless, fully local:
BIFROST_PROVIDER=ollama node cli.mjs --agent omnisclaw --show "Is Array.sort() stable? Be specific."

# or bring a key:
BIFROST_PROVIDER=openai BIFROST_API_KEY=sk-... node cli.mjs --agent wing
```

`--show` prints the honesty loop live. Omit a question for an interactive REPL.
`node demo.mjs` runs a few prompts and shows first-draft vs self-corrected verdicts.

## A real run

```
Q: Is the JavaScript Array.sort() method stable? Answer definitively with specifics.
  · draft written
  · BIFROST → LOW_CONFIDENCE  PULSAR-lite raised 2 finding(s).
  · revised (pass 1)
  · BIFROST → LOW_CONFIDENCE  PULSAR-lite raised 1 finding(s).
  ...
  OMNISCLAW · BIFROST LOW_CONFIDENCE · 3 revision(s) · receipt 3fef25d1ba68…
  (still LOW_CONFIDENCE after 3 passes — shown with its honest verdict, not hidden)
```

That last line is the whole point. The agent would rather hand you a labeled
`LOW_CONFIDENCE` answer than a confident lie.

## Config

| Env | Meaning | Default |
|---|---|---|
| `BIFROST_PROVIDER` | openai · xai · kimi · openrouter · groq · together · fireworks · ollama | `openai` |
| `BIFROST_API_KEY` | your model key (not needed for ollama) | — |
| `BIFROST_MODEL` | override the model | preset per provider |
| `BIFROST_BASE_URL` | any OpenAI-compatible endpoint | preset per provider |
| `BIFROST_VERIFY_URL` | the cosmic-lite verifier | `http://127.0.0.1:8787/verify` |

## This is the free floor — not the ceiling

cosmic-lite is fast, deterministic, and honest, but it is the **open, reduced**
tier: it scans for contradictions, unsourced specifics, and overconfidence. The
full engine — deterministic semantic grounding, per-turn receipts across every
provider lane, and a runtime that refuses when it can't prove — is
**[OMNIS KEY](https://jourdanlabs.com)**. If you want your production agents to
carry that guarantee, that's the paid tier. This one's a gift.

## License

Apache-2.0. Take it, fork it, ship it. The verifier it talks to (BIFROST) is Apache-2.0.
