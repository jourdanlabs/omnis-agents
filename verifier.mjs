// Client for the public BIFROST cosmic-lite verifier (github.com/jourdanlabs/bifrost).
// Run the verifier separately on loopback; this just asks it for a verdict +
// receipt. Same deterministic engine that ships in BIFROST — no fork, no copy.
const DEFAULT_URL = "http://127.0.0.1:8787/verify";

export function verifyUrl() {
  return process.env.BIFROST_VERIFY_URL ?? DEFAULT_URL;
}

export async function verify({ input, output, url = verifyUrl() }) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ input, output })
  });
  if (!res.ok) throw new Error(`BIFROST verify failed: ${res.status} ${(await res.text()).slice(0, 150)}`);
  // { verdict, confidence, descriptor, reasons, pulsar_findings, receipt_sha256, timestamp }
  return res.json();
}

export async function verifierHealthy(url = verifyUrl()) {
  try {
    const health = url.replace(/\/verify\/?$/, "/healthz");
    const r = await fetch(health, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}
