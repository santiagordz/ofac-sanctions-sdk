/**
 * OFAC Sanctions List Search SDK
 * https://sanctionssearch.ofac.treas.gov/
 *
 * Unofficial client built from the HTTP traffic of the public ASP.NET WebForms
 * search tool. Uses Node 18+ native fetch and cheerio for HTML parsing.
 * No credentials are required: a fresh session is obtained automatically.
 */
/** Thrown when a search parameter value is not in the site's allowed set. */
export declare class OFACValidationError extends Error {
    constructor(message: string);
}
/** Thrown when the HTTP layer returns an unexpected status. */
export declare class OFACHTTPError extends Error {
    readonly status: number;
    constructor(status: number, message: string);
}
//# sourceMappingURL=errors.d.ts.map