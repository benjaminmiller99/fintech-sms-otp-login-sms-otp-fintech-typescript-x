import assert from "node:assert/strict";
import { handleLogin } from "./otp_login.js";

const originalFetch = globalThis.fetch;
globalThis.fetch = async (_input, init) => {
  const body = JSON.parse(String(init?.body));
  assert.equal(init?.method, "POST");
  assert.equal(body.to, "+14155550123");
  return new Response(JSON.stringify({ ok: true, data: { verified: true } }), { status: 200, headers: { "content-type": "application/json" } });
};
const result = await handleLogin({ phone: "+14155550123", code: "482913" });
assert.equal(result.state, "access_granted");
assert.equal(result.events[0]?.kind, "payment_authorized");
globalThis.fetch = originalFetch;
console.log("otp decision test passed");
