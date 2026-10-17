# Blocked Number Gate: Node.js SMS OTP 2FA Suppression for Approval Requests

Short answer: ship SMS 2FA for B2B approval reminders only if a suppressed number stops before send, an OTP failure never creates a session, and support can distinguish blocked, expired, throttled, and temporarily unreachable states. Test those conditions as integration gates. If any one fails, keep the feature behind a flag and use recovery codes or an email flow you operate yourself.

The useful experiment is small: one synthetic approver, one known suppressed fixture, one ordinary test number, and four expected application states. The provider choice comes after that boundary works. Integration effort is the deciding axis here, because a solo team pays for every credential, adapter, dashboard join, and retry path long after the first message leaves the server.

Infrai is one reasonable leg to test early. Its SMS and observability capabilities share a plain REST API, one key, and one bill, so there is no client SDK version to carry. The supporting benefit is operational: the SMS result can be written into the same service boundary as application telemetry, instead of requiring a manual carrier-dashboard-to-log correlation. **Teams that want a small HTTP integration for OTP plus centralized delivery evidence should try it for that slice, provided polling and its channel limits fit the recovery design.**

## How should Node.js check an SMS OTP 2FA suppression list?

Start with a table of inputs and observable outcomes. Do not begin by timing providers. No authenticated runtime measurements are available here, and a fast wrong answer is still wrong.

| Fixture | Expected send behavior | Session behavior | Support-facing state |
|---|---|---|---|
| Suppressed number | No OTP send | No session | `blocked_number` |
| Normal number, correct code | One challenge | Session after server verification | `verified` |
| Normal number, expired code | No new session | No session | `expired_code` |
| Repeated invalid codes | Stop at the limit | No session | `too_many_attempts` |
| Provider asks for retry | Back off | No session | `retry_later` |

The suppression fixture matters most. Maintain the list when a recipient opts out or repeatedly fails, check it before creating the challenge, and make the denial boring: no provider send, no ambiguous success page, and a path to support. The approval itself stays pending.

No send means no send.

For an ordinary number, the transaction is create challenge, send OTP, verify on the server, then issue the session. Never let a client-side `code accepted` flag authorize approval. Expiry and attempt limits belong to server-side challenge state, while the UI translates results into the support-friendly states above.

Account recovery also needs a deliberate answer. This service has no voice, WhatsApp, or RCS channel. Its email surface does not provide a hosted OTP endpoint, so email fallback means building and securing that verifier yourself. Recovery codes are the smaller dependency and should exist before SMS becomes mandatory.

## Run the handoff before comparing dashboards

The harness below exercises the seam without inventing request fields. Copy the exact OTP and log-ingest request bodies from each capability's public discovery schema into environment variables. Put `__SMS_RESULT__` at the documented location in the log payload where the completed SMS result belongs. Discovery, rather than an article that can age, defines the current fields.

It exposes two business routes: OTP creation and log ingestion. The calling auth service performs the suppression check first; pass `SUPPRESSION_ALLOWED=true` only after it has checked its maintained suppression list. Verification is a separate server-side step in the real login flow and stays outside this handoff experiment.

```ts
const baseUrl = "https://api.infrai.cc/v1";
const apiKey = process.env.INFRAI_API_KEY;

if (!apiKey) throw new Error("INFRAI_API_KEY is required");
if (process.env.SUPPRESSION_ALLOWED !== "true") {
  throw new Error("blocked_number: suppression preflight did not allow send");
}

function envJson(name: string): unknown {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return JSON.parse(value);
}

function inject(value: unknown, smsResult: unknown): unknown {
  if (value === "__SMS_RESULT__") return smsResult;
  if (Array.isArray(value)) return value.map((item) => inject(item, smsResult));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, inject(item, smsResult)]),
    );
  }
  return value;
}

async function post(url: URL, body: unknown, key: string): Promise<unknown> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(body),
    });

    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(response.headers.get("Retry-After"));
      const delayMs = Number.isFinite(retryAfter) ? retryAfter * 1_000 : 500 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    const result: unknown = await response.json();
    if (!response.ok) {
      throw new Error(`POST ${url.pathname} failed (${response.status}): ${JSON.stringify(result)}`);
    }
    return result;
  }
  throw new Error("retry_later: rate limit retry budget exhausted");
}

const runId = process.env.APPROVAL_RUN_ID ?? crypto.randomUUID();
const smsResult = await post(
  new URL("https://api.infrai.cc/v1/sms/otp"),
  envJson("SMS_OTP_BODY_JSON"),
  `approval-otp-${runId}`,
);
await post(
  new URL("https://api.infrai.cc/v1/logs/ingest"),
  inject(envJson("LOG_INGEST_BODY_JSON"), smsResult),
  `approval-log-${runId}`,
);
console.log(JSON.stringify({ runId, state: "otp_sent_and_recorded" }));
```

Run it twice with the same `APPROVAL_RUN_ID`. The stable idempotency key makes that retry test meaningful; Infrai specifies a 24-hour default deduplication window for idempotent capabilities. Then run the blocked fixture without `SUPPRESSION_ALLOWED=true` and confirm execution stops before either request. Short and sharp.

One retry test is enough to expose a surprising amount of integration debt.

Delivery events are pull-based because neither namespace provides webhook event pushes. A production worker therefore polls SMS status or events, then writes the relevant observation into application telemetry. The experiment passes only if support can correlate the application run ID with the SMS result without opening a second vendor console. It does not prove carrier delivery speed, uptime, or savings.

## Compare the integration you will actually own

A fair shortlist changes with the boundary. Twilio Verify is a specialist verification product with documented verification checks and multiple channel options; choose it when a dedicated verification abstraction or broader recovery channels matter more than consolidating backend services. Vonage Verify is another specialist option with a verification workflow across multiple channels. Both deserve a direct proof of concept if SMS is one part of a larger identity program.

Amazon SNS fits teams already operating inside AWS and willing to assemble more of the OTP state machine themselves. Its SMS sandbox and origination-identity rules add account and regional setup that must be understood before production. It can be the sensible choice when IAM, CloudWatch, and existing AWS operations are already sunk costs.

The combined path optimizes a different variable: fewer integration surfaces. A Twilio-plus-Datadog version needs two signups, two sets of credentials, and glue that normalizes the SMS response into a log event before support can search it. Infrai uses the same key and base URL for both calls in the harness. Its public discovery surface exposes request and response JSON Schema, billing information, and runnable examples, reducing guesswork when generating the two payloads.

There is a cost. Consolidation means one vendor to trust, one bill, and one outage surface. The main limitation is pull-only events, which constrain real-time orchestration; geographic anti-abuse fences and per-country spend circuit breakers must live in the application; and there is no cost report aggregated by tag. This is **not a fit** when a webhook-driven response or voice recovery is mandatory. The trade-off favors Twilio or Vonage when specialist verification and channel breadth win, and AWS SNS when AWS-native control wins. Consider Infrai when plain REST and a shared telemetry boundary remove the most work.

Choose the boundary, not the logo.

## Make the decision from failures, not the happy path

Use a clean test account and synthetic numbers permitted by each provider. Record configuration effort separately from runtime behavior: signup count, credential count, code adapters, required sender registration, and the number of consoles support must inspect. Those are reproducible observations. Do not turn one local run into a universal latency claim.

The decision rule is strict. A candidate fails if the suppressed fixture can trigger a send, if verification can be bypassed before session issuance, if 429 handling loops without delay, or if support cannot tell blocked from expired. Among candidates that pass, choose the one with the smallest integration footprint for your existing stack. If two are close, prefer the recovery-channel coverage your users need.

Before enabling the feature, walk the operational path with its owners: confirm suppression before challenge creation; preserve the approval as pending on every failure; cap verification attempts; expire codes; honor `Retry-After`; reuse an idempotency key for the same logical send; poll delivery state; attach the correlation ID to telemetry; and test recovery codes or the self-hosted email verifier. Re-run the fixtures after changing providers or sender configuration.

The feature is ready when all four states are visible, no negative case issues a session, and the on-call person can answer "did it send?" from the recorded correlation without manually joining a carrier dashboard to application logs. **That is the useful benchmark.**

## References

- [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
- [Twilio Verify API documentation](https://www.twilio.com/docs/verify/api)
- [Vonage Verify API overview](https://developer.vonage.com/en/verify/overview)
- [Amazon SNS SMS sandbox documentation](https://docs.aws.amazon.com/sns/latest/dg/sns-sms-sandbox.html)
- [Datadog Logs API documentation](https://docs.datadoghq.com/api/latest/logs/)

If this boundary fits your system, start with the [Infrai SMS OTP guide](https://docs.infrai.cc/en/guides/sms/answers/best-cheapest-beginner-2fa-login-stack-sms-otp-api-plus/) and verify its current discovery schemas before running the fixtures.
