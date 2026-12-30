# Unofficial status and data limits

## Unofficial

This package is not affiliated with, endorsed by, or supported by OFAC or the U.S. Department of the Treasury. The sanctions data comes from U.S. government public services. The repository code is MIT licensed.

## What the code does

- `OFACSanctionsClient` parses the public HTML search tool. OFAC can change that HTML without notice; parsing can break or return incomplete data.
- `OFACSlsClient` calls the public SLS API and parses the enhanced XML shapes observed in production (`src/sls-types.ts`). Formats are not guaranteed to stay stable.
- Neither client performs compliance screening end-to-end. They return data as parsed from OFAC responses.

## What this documentation does not claim

- No legal or compliance certification.
- No guarantee that every OFAC list field is mapped.
- No promise about OFAC uptime, rate limits, or content accuracy beyond what a given response contains.

Verify important results against official OFAC sources. Prefer official bulk files from OFAC when you need full-list production screening outside this SDK's scope.
