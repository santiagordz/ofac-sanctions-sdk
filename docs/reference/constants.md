# Constants

Exported from `src/sls-client.ts` via the package entry.

## `SLS_BASE_URL`

```ts
const SLS_BASE_URL: "https://sanctionslistservice.ofac.treas.gov";
```

Default base URL for `OFACSlsClient`. Override with `OFACSlsClientOptions.baseUrl` (trailing slashes are stripped).

## `SLS_DOWNLOAD_FILENAMES`

```ts
const SLS_DOWNLOAD_FILENAMES: readonly [
  "SDN_ENHANCED.ZIP",
  "SDN_ENHANCED.XML",
  "SDN_ADVANCED.XML",
  "SDN_ADVANCED.ZIP",
  "SDN.XML.ZIP",
  "SDN.XML",
  "SDN.CSV",
  "ADD.CSV",
  "ALT.CSV",
  "SDN_COMMENTS.CSV",
  "SDN.FF",
  "ADD.FF",
  "ALT.FF",
  "SDN_COMMENTS.FF",
  "CONS_ENHANCED.ZIP",
  "CONS_ADVANCED.ZIP",
  "CONS_ENHANCED.XML",
  "CONS_ADVANCED.XML",
  "CONSOLIDATED.XML",
  "CONSOLIDATED.ZIP",
  "CONS_PRIM.CSV",
  "CONS_ADD.CSV",
  "CONS_ALT.CSV",
  "CONS_COMMENTS.CSV",
  "CONS_PRIM.FF",
  "CONS_ADD.FF",
  "CONS_ALT.FF",
  "CONS_COMMENTS.FF",
];
```

The 28 file names documented for `GET /api/download/{filename}`. The TypeScript type `SlsDownloadFilename` also allows other strings so future OFAC names still compile; the server may reject unknown names.
