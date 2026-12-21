/**
 * OFAC Sanctions List Search SDK
 * https://sanctionssearch.ofac.treas.gov/
 *
 * Unofficial client built from the HTTP traffic of the public ASP.NET WebForms
 * search tool. Uses Node 18+ native fetch and cheerio for HTML parsing.
 * No credentials are required: a fresh session is obtained automatically.
 */
// ─── Errors ───────────────────────────────────────────────────────────────────
/** Thrown when a search parameter value is not in the site's allowed set. */
export class OFACValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = "OFACValidationError";
    }
}
/** Thrown when the HTTP layer returns an unexpected status. */
export class OFACHTTPError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
        this.name = "OFACHTTPError";
    }
}
//# sourceMappingURL=errors.js.map