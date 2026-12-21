/**
 * Official OFAC Sanctions List Service (SLS) API with ofac-sanctions-sdk.
 *
 * Run from the repository root:
 *   npm run build
 *   node --experimental-strip-types examples/sls-official-api.ts
 */
import { OFACSlsClient, OFACSanctionsClient, OFACHTTPError } from "../dist/index.js";

const sls = new OFACSlsClient();

// 1. Health check and catalogs
console.log("SLS alive:", await sls.alive());
console.log("Lists:", await sls.getSanctionsLists());
const programs = await sls.getSanctionsPrograms();
console.log("Programs:", programs.length);

// 2. One entity, fully parsed (enhanced XML)
const kave = await sls.getEntity(30629);
console.log("\nEntity 30629:", kave?.primaryName, "|", kave?.entityType, "|", kave?.sanctionsPrograms.map((p) => p.name).join(", "));
console.log("  legal authorities:", kave?.legalAuthorities.map((a) => a.name).join("; "));

const person = await sls.getEntity(25079);
const dob = person?.features.find((f) => f.type === "Birthdate");
console.log("Entity 25079:", person?.primaryName, "| DOB", dob?.value, "| aliases", person?.names.filter((n) => !n.isPrimary).length);

// Raw XML when you need it
const rawXml = await sls.getEntityXml(30629);
console.log("Raw XML length:", rawXml.length);

// 3. Entities filtered by list and program
const cuba = await sls.getEntities({ list: "SDN List", program: "CUBA" });
console.log("\nSDN List + CUBA:", cuba.length, "entities");
for (const e of cuba.slice(0, 5)) console.log("  [" + e.id + "] " + e.primaryName + " | " + e.entityType);

// 4. Publication history and deltas
const history = await sls.getChangeHistory(2026, 12);
console.log("\nPublications in Dec 2026:", history.map((p) => p.publicationID).join(", "));
const latest = await sls.getLatestChanges();
const count = (a: string | undefined) => latest.entities.filter((e) => e.action === a).length;
console.log(
  "Latest delta:", latest.datePublished, latest.publicationType,
  "| added", count("add"), "| removed", count("remove"), "| modified", latest.entities.filter((e) => !e.action).length
);
if (history[0]) {
  const byId = await sls.getChanges(history[0].publicationID);
  console.log("Delta for publication", byId.publicationId, ":", byId.entities.length, "entities");
}

// 5. Download an official file
const csv = await sls.downloadFile("CONS_PRIM.CSV");
console.log("\nCONS_PRIM.CSV:", csv.byteLength, "bytes,", csv.contentType);
console.log(csv.text().split("\n")[0]);

// 6. Custom dataset as of a past date (CONS is much smaller than SDN)
const cons = await sls.getCustomList({ listType: "CONS", publicationDate: "2026-01-15" });
console.log("\nCONS dataset as of 2026-01-15:", cons.length, "chars");

// 7. Combine fuzzy search with the official record
const search = new OFACSanctionsClient();
const hits = await search.search({ name: "Maduro", minScore: 80 });
const official = await search.sls.getEntity(hits.matches[0].id);
console.log("\nSearch hit", hits.matches[0].id, "-> official SLS record:", official?.primaryName);

// Errors
try {
  await sls.getChanges(999999999);
} catch (err) {
  if (err instanceof OFACHTTPError) console.log("\nCaught HTTP error:", err.status, err.message.slice(0, 120));
  else throw err;
}
