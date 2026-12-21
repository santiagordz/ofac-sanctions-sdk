/**
 * Basic usage of ofac-sanctions-sdk.
 *
 * Run from the repository root:
 *   npm run build
 *   node --experimental-strip-types examples/basic.ts
 */
import {
  OFACSanctionsClient,
  OFACValidationError,
} from "../dist/index.js";

const client = new OFACSanctionsClient();

// 1. Fuzzy name search
const maduro = await client.search({ name: "Maduro", minScore: 80 });
console.log("Maduro (minScore 80): " + maduro.count + " matches");
for (const m of maduro.matches.slice(0, 5)) {
  console.log("  [" + m.id + "] " + m.name + " | " + m.type + " | " + m.programs.join(", ") + " | score " + m.score);
}

// 2. Filter-only search (no name): OFAC leaves the score blank, so score is null
const vessels = await client.search({ type: "Vessel", programs: "CUBA" });
console.log("\nVessels in CUBA: " + vessels.count + " matches");
for (const m of vessels.matches) {
  console.log("  [" + m.id + "] " + m.name + " | score " + m.score);
}

// 3. Full record details (works for Individuals, Entities, Vessels and Aircraft)
for (const id of [25079, 58359, 15049, 25512]) {
  const d = await client.getDetails(id);
  const label = d.lastName
    ? d.lastName + ", " + (d.firstName ?? "")
    : d.vesselName ?? d.entityName ?? "";
  console.log("\nDetails " + id + ": layout=" + d.layout + " name=" + label + " programs=" + d.programs.join(", "));
}

// 4. Metadata
console.log("\nTypes:", await client.getTypes());
console.log("Lists:", await client.getLists());
console.log("List updates:", await client.getListUpdates());

// 5. Invalid filters throw OFACValidationError
try {
  await client.search({ country: "Narnia" });
} catch (err) {
  if (err instanceof OFACValidationError) {
    console.log("\nCaught validation error:", err.message.slice(0, 80) + "...");
  } else {
    throw err;
  }
}
