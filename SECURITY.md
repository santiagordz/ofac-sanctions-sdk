# Security

## Supported versions

| Version | Notes |
| ------- | ----- |
| 0.2.x   | Current published line on npm (`package.json` version `0.2.0`). |
| 0.1.x   | Previous release line (`v0.1.0`). |

Which lines receive security fixes is not recorded in this repository. See [Questions for the owner](#questions-for-the-owner).

## Reporting a vulnerability

Do not open a public issue for a security vulnerability if a private channel is available.

This repository's GitHub [private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability) setting is currently **disabled** (confirmed via the GitHub API for `santiagordz/ofac-sanctions-sdk`). No security contact email is published in `package.json` or elsewhere in the repo.

Until the maintainer documents a private channel, you can:

- Prefer enabling and using GitHub private vulnerability reporting once the owner turns it on.
- For non-sensitive bugs, use the public [issue tracker](https://github.com/santiagordz/ofac-sanctions-sdk/issues).

There is no documented acknowledgement window or support SLA in this repository.

## Notes for users

- The SDK does not require or store API credentials.
- `OFACSanctionsClient` keeps short-lived ASP.NET session cookies and view state in memory and refreshes them after about eight minutes (`SESSION_TTL_MS` in `src/client.ts`).
- If you capture network traffic (HAR files) while debugging, remember that HAR files contain cookies and full request and response bodies. Do not commit or share them.

## Questions for the owner

- Which private vulnerability reporting channel should this file recommend (GitHub private vulnerability reporting, a specific email, or something else)?
- Which release lines are supported for security fixes, and for how long?
- Is there a target acknowledgement or response time to publish?
