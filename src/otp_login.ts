import { z } from "zod";
import { infrai, InfraiError } from "./infrai.js";

const loginBody = z.object({ phone: z.string().regex(/^\+[1-9]\d{7,14}$/), code: z.string().regex(/^\d{6}$/).optional() });
export type PaymentEvent = { id: string; kind: "payment_authorized" | "payment_review"; amountCents: number };
export type LoginResult = { state: "code_sent" | "access_granted"; events: PaymentEvent[]; audit: string };
const events: PaymentEvent[] = [{ id: "pay_2048", kind: "payment_authorized", amountCents: 12900 }];

export async function handleLogin(input: unknown): Promise<LoginResult> {
  const parsed = loginBody.parse(input);
  if (!parsed.code) { await infrai.sms.otp({ to: parsed.phone }); return { state: "code_sent", events: [], audit: "otp_requested" }; }
  try {
    await infrai.sms.verify({ to: parsed.phone, code: parsed.code });
  } catch (error) {
    if (error instanceof InfraiError && error.status < 500) throw new Error("verification_rejected");
    throw error;
  }
  return { state: "access_granted", events, audit: "payment_events_released_after_phone_verification" };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const phone = process.env.DEMO_PHONE;
  if (!phone) throw new Error("Set DEMO_PHONE before running the demo");
  console.log(await handleLogin({ phone }));
}
