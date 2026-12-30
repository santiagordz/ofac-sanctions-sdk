# Download official list files

Download one of the official files from `GET /api/download/{filename}`, or build a custom enhanced-XML snapshot.

## Named file

Known names are listed in `SLS_DOWNLOAD_FILENAMES` (28 entries). Other filenames are allowed in the type so future OFAC names still type-check; the server may still reject unknown names with HTTP 400.

```ts
import { OFACSlsClient } from "ofac-sanctions-sdk";

const sls = new OFACSlsClient();
const file = await sls.downloadFile("CONS_PRIM.CSV");
console.log(file.byteLength, file.contentType);
console.log(file.text().split("\n")[0]);
```

Live output:

```text
268568 text/csv
9640,"ABU TEIR, Mohammed","individual","NS-PLC",-0- ,-0- ,-0- ,-0- ,-0- ,-0- ,-0- ,"DOB 1951; POB Umm Tuba."
```

`file.data` is a `Uint8Array`. Redirects from SLS to file storage are followed by `fetch`.

## Custom list snapshot

`listType` is `SDN` or `CONS` (case-insensitive on input; sent uppercased). Optional `publicationDate` accepts `YYYY-MM-DD` or `MM/DD/YYYY`.

```ts
const xml = await sls.getCustomList({
  listType: "CONS",
  publicationDate: "2026-01-15",
});
console.log(xml.length);
```

Live output:

```text
3549158
```

OFAC includes a usage warning in this data. See [OFAC's warning about SLS data](../concepts/unofficial-status-and-limits.md#ofacs-warning-about-sls-data).

## Related

- [downloadFile](../reference/ofac-sls-client.md#downloadfilefilename)
- [SLS_DOWNLOAD_FILENAMES](../reference/constants.md)
