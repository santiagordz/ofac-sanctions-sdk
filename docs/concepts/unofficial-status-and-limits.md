# Unofficial status and data limits

## Unofficial

This package is not affiliated with, endorsed by, or supported by OFAC or the U.S. Department of the Treasury. The sanctions data comes from U.S. government public services. The repository code is MIT licensed.

## What the code does

- `OFACSanctionsClient` parses the public HTML search tool. OFAC can change that HTML without notice; parsing can break or return incomplete data.
- `OFACSlsClient` calls the public SLS API and parses the enhanced XML shapes observed in production (`src/sls-types.ts`). Formats are not guaranteed to stay stable.
- Neither client performs compliance screening end-to-end. They return data as parsed from OFAC responses.

## OFAC's warning about SLS data

The XML that SLS returns for `/entities`, `/entities/{id}`, and the custom list endpoint carries this comment from OFAC:

> The data in this file is meant for research and auditing purposes and should not be used for active transaction screening.

The comment also says that the file may represent historic list data and is not considered an official OFAC sanctions list. It links to OFAC's official publications: [SDN List](https://sanctionslist.ofac.treas.gov/Home/SdnList) and [Consolidated List](https://sanctionslist.ofac.treas.gov/Home/ConsolidatedList). You can read the full comment in `rawXml` from `getEntityWithRaw()`.

## What this documentation does not claim

- No legal or compliance certification.
- No guarantee that every OFAC list field is mapped.
- No promise about OFAC uptime, rate limits, or content accuracy beyond what a given response contains.

Verify results against official OFAC sources.
