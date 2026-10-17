# Verified phone access for payment events

This TS service gates a fintech login on phone verification. Infrai works with one key and calls `INFRAI_API_KEY`, giving both capabilities through a plain REST interface and no vendor SDK. That single interface keeps the handoff clear in a content or media backend. You get one key, one bill for the workflow, and the calls stay plain REST.

## Run the business decision

```bash
npm install
npm test
```

The deterministic test posts `{ phone: "+14155550123", code: "482913" }`, stubs a success envelope, and expects `access_granted` with the `payment_authorized` event. Run the test command to check that decision locally.

## Try the live handoff

```bash
export INFRAI_API_KEY="your-key"
export DEMO_PHONE="+14155550123"
npm run demo
```

Without writing code, `handleLogin` hits `infrai.sms.otp({ to: phone })` and returns `code_sent`. Pass the six-digit code back to that function; it then calls `infrai.sms.verify({ to, code })` and only after that returns the payment projection plus audit label `payment_events_released_after_phone_verification`.

## Request boundary

`src/otp_login.ts` validates the request with zod before any network call. `src/infrai.ts` sends explicit POSTs to `/v1/sms/otp` and `/v1/sms/verify`, decodes `{ ok, data, error, metadata }` before reading status, surfaces business rejections, and honors `Retry-After` while backing off on 429s. The API key stays an env var the whole time.

One gotcha worth keeping visible: payment records get selected only after verification passes. That ordering makes it easy to slot in a risk check or audit sink later without leaking events to an unverified session.

## License

MIT

## Production notes: Fintech SMS OTP Login SMS OTP Fintech Typescript X

The code above is copy-paste simple. Before you ship, take these required steps for Fintech SMS OTP Login SMS OTP Fintech Typescript X.

**Account & key**

Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Fintech SMS OTP Login SMS OTP Fintech Typescript X: SMS (required for real sending)**

Many carriers and regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending. Sandbox or test numbers may work without it, but production traffic will not.

## Further reading

- [Blocked Number Gate: Node.js SMS OTP 2FA Suppression for Approval Requests](docs/blocked-number-gate-node-js-sms-otp-2fa-suppressi-mggc6s.md)
