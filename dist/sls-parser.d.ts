/**
 * XML parsers for the official OFAC Sanctions List Service (SLS).
 * Handles both the enhanced XML (`/entities`) and delta files (`/changes`),
 * which share the same `<sanctionsData><entities><entity>` shape.
 */
import type { Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import type { SlsEntity } from "./sls-types.js";
type El = Cheerio<AnyNode>;
export interface ParsedSlsDocument {
    entities: SlsEntity[];
    dataAsOf?: string;
    datePublished?: string;
    publicationType?: string;
}
export declare function parseEntity(e: El): SlsEntity;
/** Parses an enhanced-XML or delta `<sanctionsData>` document. */
export declare function parseSlsDocument(xml: string): ParsedSlsDocument;
export {};
//# sourceMappingURL=sls-parser.d.ts.map