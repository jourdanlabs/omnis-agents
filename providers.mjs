// Bring-your-own-model. Any OpenAI-compatible endpoint works; presets just fill
// in the base URL + a sane default model so a newcomer can clone and run with
// one key (or none, for local Ollama).
export const PROVIDERS = {
  openai:     { base: "https://api.openai.com/v1",              model: "gpt-4o-mini",                          env: "OPENAI_API_KEY" },
  xai:        { base: "https://api.x.ai/v1",                    model: "grok-2-latest",                        env: "XAI_API_KEY" },
  kimi:       { base: "https://api.moonshot.ai/v1",             model: "kimi-k2",                              env: "MOONSHOT_API_KEY" },
  openrouter: { base: "https://openrouter.ai/api/v1",           model: "deepseek/deepseek-chat",               env: "OPENROUTER_API_KEY" },
  groq:       { base: "https://api.groq.com/openai/v1",         model: "llama-3.3-70b-versatile",              env: "GROQ_API_KEY" },
  together:   { base: "https://api.together.xyz/v1",            model: "deepseek-ai/DeepSeek-V3",              env: "TOGETHER_API_KEY" },
  fireworks:  { base: "https://api.fireworks.ai/inference/v1",  model: "accounts/fireworks/models/deepseek-v3", env: "FIREWORKS_API_KEY" },
  ollama:     { base: "http://localhost:11434/v1",             model: "llama3.1",                             env: null }
};

// Resolve config from env/flags. BIFROST_PROVIDER picks a preset; BIFROST_BASE_URL,
// BIFROST_MODEL, BIFROST_API_KEY override any piece (or drive a custom endpoint).
export function resolveConfig(overrides = {}) {
  const providerName = overrides.provider ?? process.env.BIFROST_PROVIDER ?? "openai";
  const preset = PROVIDERS[providerName] ?? {};
  const base = overrides.base ?? process.env.BIFROST_BASE_URL ?? preset.base;
  const model = overrides.model ?? process.env.BIFROST_MODEL ?? preset.model;
  const apiKey = overrides.apiKey ?? process.env.BIFROST_API_KEY ?? (preset.env ? process.env[preset.env] : "") ?? "";
  if (!base) throw new Error(`unknown provider "${providerName}". Set BIFROST_BASE_URL, or pick one of: ${Object.keys(PROVIDERS).join(", ")}`);
  return { providerName, base: base.replace(/\/+$/, ""), model, apiKey };
}

// Returns a complete(system, user) => string against an OpenAI-compatible API.
export function makeComplete(config) {
  const { base, model, apiKey } = config;
  return async function complete(system, user) {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        temperature: 0.3
      })
    });
    if (!res.ok) throw new Error(`model call failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "";
  };
}
