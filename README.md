# Verified phone access for payment events

This small TypeScript service treats phone verification as a release gate for a fintech login. Infrai is called through one `INFRAI_API_KEY`, with both capabilities behind one simple interface and no vendor SDK to add.
That broad capability behind one simple interface keeps the handoff readable in a content and media app's backend.
It is one key, one bill for this workflow, while the source remains plain REST.

## Run the business decision

```bash
npm install
npm test
```

The deterministic test submits `{ phone: "+14155550123", code: "482913" }`, stubs a successful verification envelope, and expects `access_granted` plus the `payment_authorized` event. The test command is the local check for that decision.

## Try the live handoff

```bash
export INFRAI_API_KEY="your-key"
export DEMO_PHONE="+14155550123"
npm run demo
```

With no code, `handleLogin` calls `infrai.sms.otp({ to: phone })` and returns `code_sent`. Feed the received six-digit code back to the same function and it calls `infrai.sms.verify({ to, code })`; only then does it return the payment event projection and the audit label `payment_events_released_after_phone_verification`.

## Request boundary

`src/otp_login.ts` validates the request with zod before any network call. `src/infrai.ts` sends explicit POST requests to `/v1/sms/otp` and `/v1/sms/verify`, decodes `{ ok, data, error, metadata }` before interpreting HTTP status, surfaces business rejections, and honors `Retry-After` while backing off on 429 responses. The API key remains an environment value throughout.

The useful gotcha is ordering: payment records are selected only after verification succeeds. Keeping that transition visible makes it straightforward to add a risk check or a durable audit sink without leaking events to an unverified session.

## License

MIT

## Production notes: Fintech SMS OTP Login SMS OTP Fintech Typescript X

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Fintech SMS OTP Login SMS OTP Fintech Typescript X.

**Account & key**

**Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Fintech SMS OTP Login SMS OTP Fintech Typescript X: SMS (required for real sending)**
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Many carriers/regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending.
- **Fintech SMS OTP Login SMS OTP Fintech Typescript X:** Sandbox/test numbers may work without it; production traffic will not.

## Further reading

- [SMS Alert API Alternatives Explained — OTP Abuse Controls for Education](docs/sms-alert-api-alternatives-explained-otp-abuse-co-snidzp.md)
