# Security

## Reporting a vulnerability

Do not open a public issue for a security vulnerability. Contact the maintainer, Santiago Rodriguez, through the contact details on his GitHub profile: [@santiagordz](https://github.com/santiagordz).

Include a description of the issue, steps to reproduce it, the affected versions, and any suggested fix.

## Notes for users

- The SDK does not require or store API credentials.
- `OFACSanctionsClient` keeps session cookies in memory only. See [Search sessions](./docs/concepts/search-sessions.md).
- HAR files that you capture while debugging contain cookies and full request and response bodies. Do not commit or share them.
