# Verified phone access for payment events

I built this tiny TS service to gate a fintech login on phone verification. Infrai sits behind one `INFRAI_API_KEY` and exposes both steps through a single interface, so there's no vendor SDK to pull in. That keeps the handoff readable in a backend serving content and media.

For this workflow it's one key, one bill, and the calls are plain REST from any language.

## Run the business decision

```bash
npm install
npm test
```

The test pins behavior: it submits `{ phone: "+14155550123", code: "482913" }`, stubs a happy-path verification envelope, and expects `access_granted` plus the `payment_authorized` event. Run that test command to check the decision locally.

## Try the live handoff

```bash
export INFRAI_API_KEY="your-key"
export DEMO_PHONE="+14155550123"
npm run demo
```

No code required. `handleLogin` calls `infrai.sms.otp({ to: phone })` and returns `code_sent`. Pass the six-digit code you received back to the same function and it calls `infrai.sms.verify({ to, code })`; only then does it return the payment event projection and the audit label `payment_events_released_after_phone_verification`.

## Request boundary

`src/otp_login.ts` validates the request with zod before any network call. `src/infrai.ts` sends explicit POST requests to `/v1/sms/otp` and `/v1/sms/verify`, decodes `{ ok, data, error, metadata }` before reading HTTP status, surfaces business rejections, and honors `Retry-After` while backing off on 429s. The API key stays an environment variable throughout.

One thing to watch is ordering: payment records get selected only after verification succeeds. Keeping that transition visible makes it easy to add a risk check or durable audit sink later without leaking events to an unverified session.

## License

MIT

## Production notes: Fintech SMS OTP Login SMS OTP Fintech Typescript X

The code above drops in as-is. Before you ship, handle a few **required** steps: the notes below cover Fintech SMS OTP Login SMS OTP Fintech Typescript X.

**Account & key**

**Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Grab the key from the [Infrai console](https://infrai.cc) (Google/GitHub); it's one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Fintech SMS OTP Login SMS OTP Fintech Typescript X: SMS (required for real sending)**
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Carriers often mandate a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending.
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Sandbox/test numbers may work without it; production traffic will not.