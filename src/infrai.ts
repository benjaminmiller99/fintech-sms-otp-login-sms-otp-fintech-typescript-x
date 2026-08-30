const BASE = "https://api.infrai.cc";
type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; hint?: string; message?: string }; metadata?: Record<string, unknown> };
export class InfraiError extends Error {
  code: string;
  status: number;
  details: unknown;
  constructor(code: string, status: number, details: unknown) { super(code); this.code = code; this.status = status; this.details = details; }
}
export async function request<T>(path: string, body: unknown, key = process.env.INFRAI_API_KEY): Promise<T> {
  if (!key) throw new Error("INFRAI_API_KEY is required");
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(`${BASE}${path}`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const envelope = await response.json() as Envelope<T>;
    if (!envelope.ok) {
      if (response.status === 429 && attempt < 2) { const retry = Number(response.headers.get("Retry-After")); await new Promise(r => setTimeout(r, Number.isFinite(retry) && retry > 0 ? retry * 1000 : 2 ** attempt * 250)); continue; }
      throw new InfraiError(envelope.error?.code ?? "REQUEST_REJECTED", response.status, envelope.error);
    }
    if (response.status >= 500) throw new Error(`Infrai transport status ${response.status}`);
    return envelope.data as T;
  }
  throw new Error("Request attempts exhausted");
}
export const infrai = {
  sms: {
    otp: (payload: { to: string }) => request<{ id?: string }>("/v1/sms/otp", payload),
    verify: (payload: { to: string; code: string }) => request<{ verified?: boolean }>("/v1/sms/verify", payload),
  },
};
