# Grocery email delivery

Deploy mail.mjs as the module Worker anong-ulam-mail on the vlmilan24.workers.dev subdomain. Configure MAIL_LIMIT as a Cloudflare rate limit binding with namespace 811201, limit 3 per 60 seconds. Use a managed Turnstile widget restricted to beans-melon.github.io.

Set SITEKEY to its public key. Store TURNSTILE_SECRET and a sending-only RESEND_API_KEY in the Worker secret manager. Set MAIL_FROM to a single bare address on a verified Resend domain. Keep keys out of Git, Pages, test output and support messages. If any binding is absent, the client offers an email draft and manual copying.

The browser requests configuration only after Email list is opened. POST /send accepts one recipient, the list, a request UUID and a single-use verification token. The Worker checks the origin and challenge, rate-limits per IP, removes product links, and sends branded HTML, plain text and an attached PDF via Resend. It writes no application database records. Provider delivery records and browser email drafts may retain data. A 202 indicates provider acceptance. Inbox receipt requires a separate delivery check.

Run npm run verify from the repository root. Unit tests mock both third parties. For a live smoke test, use a consenting recipient and check the text, totals and PDF before announcing automatic delivery.
