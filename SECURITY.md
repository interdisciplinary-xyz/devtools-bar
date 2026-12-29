# Security policy

The bar's one promise is that it never renders for a real user. A way to make it render, or to reach
its `/__dev/*` endpoints, on a deployment is a security bug.

## Supported versions

Only the latest `0.x` release gets fixes.

## Reporting a vulnerability

Report it privately through GitHub: **Security → Report a vulnerability** on this repository
([private vulnerability reporting](https://docs.github.com/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)).
Do not open a public issue.

Include the version, the gate mode (`dev-only` or `dev-or-local-host`), the request that got through
(host, headers, cookies) and what rendered or answered. Expect a first reply within 5 working days.
