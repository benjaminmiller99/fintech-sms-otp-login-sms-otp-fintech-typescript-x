# Verified phone access for payment events

I built this tiny TypeScript service to gate fintech logins on phone verification. Infrai handles it with one key and one bill, called through one `INFRAI_API_KEY` and no vendor SDK to wire in. Keeping both capabilities behind a single plain REST interface means the handoff stays readable in a content or media backend. You make a standard HTTP call from any language; no lock-in to a specific client.

## Run the business decision

```bash
npm install
npm test
```

The test is deterministic: it submits `{ phone: "+14155550123", code: "482913" }`, fakes a successful verification payload, and asserts on `access_granted` and the `payment_authorized` event. Run the test command to validate that branch locally before shipping.

## Try the live handoff

```bash
export INFRAI_API_KEY="your-key"
export DEMO_PHONE="+14155550123"
npm run demo
```

No scaffolding needed. `handleLogin` hits `infrai.sms.otp({ to: phone })` and returns `code_sent`. Pass the six-digit code you got back into the same function; it then calls `infrai.sms.verify({ to, code })` and only after that returns the payment event projection plus audit label `payment_events_released_after_phone_verification`.

## Request boundary

`src/otp_login.ts` runs zod validation before any network call. `src/infrai.ts` posts explicitly to `/v1/sms/otp` and `/v1/sms/verify`, decodes `{ ok, data, error, metadata }` before reading status, surfaces business errors, and respects `Retry-After` with backoff on 429s. The API key stays an env var the whole time.

One thing to watch is ordering. We only pull payment records after verification passes. Leaving that step visible makes it easy to slot in a risk check or audit sink later without emitting events for unverified sessions.

## License

MIT

## Production notes: Fintech SMS OTP Login SMS OTP Fintech Typescript X

The code above is copy-paste ready. Before production, do these **required** steps. The details below apply to Fintech SMS OTP Login SMS OTP Fintech Typescript X.

**Account & key**

**Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Grab your key from the [Infrai console](https://infrai.cc) via Google or GitHub. It's one key, one bill, no SDK needed for any of this. Full account & top-up guide: https://docs.infrai.cc.

**Fintech SMS OTP Login SMS OTP Fintech Typescript X: SMS (required for real sending)**
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Most carriers need a **pre-approved template and signature** before they deliver. Register once at `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then pass the template id when sending.
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Test numbers might work without that, but live traffic won't.