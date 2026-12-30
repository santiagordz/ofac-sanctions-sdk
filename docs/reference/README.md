# API reference

Public surface of `ofac-sanctions-sdk` as exported from `src/index.ts`.

## Values

| Export | Kind | Doc |
| --- | --- | --- |
| `OFACSanctionsClient` | class | [ofac-sanctions-client.md](./ofac-sanctions-client.md) |
| `OFACSlsClient` | class | [ofac-sls-client.md](./ofac-sls-client.md) |
| `SLS_BASE_URL` | `string` constant | [constants.md](./constants.md) |
| `SLS_DOWNLOAD_FILENAMES` | readonly string array | [constants.md](./constants.md) |
| `OFACValidationError` | error class | [errors.md](./errors.md) |
| `OFACHTTPError` | error class | [errors.md](./errors.md) |

## Types (search client)

From `src/types.ts`: [types.md](./types.md)

`SdnType`, `ListName`, `SearchParams`, `SearchMatch`, `SearchResponse`, `Identification`, `Alias`, `Address`, `EntityLayout`, `EntityDetails`, `ListUpdateInfo`, `OFACSanctionsClientOptions`

## Types (SLS)

From `src/sls-types.ts`: [sls-types.md](./sls-types.md)

`OFACSlsClientOptions`, `SlsDeltaAction`, `SlsEntityType`, `SlsTypedValue`, `SlsDateRange`, `SlsTranslation`, `SlsName`, `SlsAddressTranslation`, `SlsAddress`, `SlsFeature`, `SlsIdentityDocument`, `SlsRelationship`, `SlsSanctionsListRef`, `SlsSanctionsProgramRef`, `SlsSanctionsTypeRef`, `SlsLegalAuthority`, `SlsEntity`, `SlsEntitiesQuery`, `SlsEntitiesResult`, `SlsEntityResult`, `SlsPublication`, `SlsChangeDelta`, `SlsKnownDownloadFilename`, `SlsDownloadFilename`, `SlsDownloadedFile`, `SlsCustomListType`, `SlsCustomListParams`

Internal modules such as `src/sls-parser.ts` are not part of the public export map.
