# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | ✅        |

## Reporting a vulnerability

Please do **not** open a public issue for security vulnerabilities.

Instead, report it privately to the maintainer, Santiago Rodriguez, through their GitHub profile ([@santiagordz](https://github.com/santiagordz)). Include a description of the issue, steps to reproduce, affected versions and any suggested fix. You can expect an acknowledgement within a few days.

## Notes for users

- The SDK does not require or store credentials. It only keeps short-lived ASP.NET session cookies in memory.
- If you capture network traffic (HAR files) while debugging, remember that HAR files contain cookies and full request/response bodies. Never commit or share them.
