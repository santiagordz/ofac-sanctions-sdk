import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OFACSanctionsClient, OFACHTTPError } from "../../dist/index.js";
import { fixture, mockFetch } from "../helpers.mjs";

let mock;
afterEach(() => mock?.restore());

function detailsMock() {
  return mockFetch({
    details: {
      25079: fixture("details_25079.html"),
      58359: fixture("details_58359.html"),
      15049: fixture("details_15049.html"),
      25512: fixture("details_25512.html"),
    },
  });
}

test("parses the Individual layout", async () => {
  mock = detailsMock();
  const d = await new OFACSanctionsClient().getDetails(25079);
  assert.equal(d.layout, "Individual");
  assert.equal(d.type, "Individual");
  assert.equal(d.list, "SDN");
  assert.equal(d.lastName, "FLORES DE MADURO");
  assert.equal(d.firstName, "Cilia Adela");
  assert.ok(d.dateOfBirth);
  assert.deepEqual(d.programs, ["VENEZUELA"]);
  assert.ok(d.identifications.length > 0);
  assert.ok(d.aliases.length > 0);
  assert.ok(d.identifications.some((i) => i.type === "Cedula No."));
});

test("parses the Entity layout", async () => {
  mock = detailsMock();
  const d = await new OFACSanctionsClient().getDetails("58359");
  assert.equal(d.layout, "Entity");
  assert.equal(d.type, "Entity");
  assert.equal(d.list, "SDN");
  assert.equal(d.entityName, "VAST MART SDN BHD");
  assert.deepEqual(d.programs, ["IFSR", "NPWMD"]);
  assert.ok(d.remarks?.includes("SWEET OCEAN"));
  assert.ok(d.identifications.some((i) => i.id === "202001037871"));
  assert.ok(d.addresses.some((a) => a.country === "Malaysia"));
});

test("parses the Vessel layout", async () => {
  mock = detailsMock();
  const d = await new OFACSanctionsClient().getDetails(15049);
  assert.equal(d.layout, "Vessel");
  assert.equal(d.type, "Vessel");
  assert.equal(d.vesselName, "FOREST");
  assert.equal(d.callSign, "T2DM4");
  assert.equal(d.flag, "Iran");
  assert.equal(d.tonnage, "35124");
  assert.equal(d.vesselType, "Chemical/Products Tanker");
  assert.equal(d.grossRegisteredTonnage, "25214");
  assert.deepEqual(d.programs, ["IRAN"]);
  assert.ok(d.identifications.some((i) => i.id === "IMO 9283760"));
  assert.ok(d.aliases.length >= 1);
});

test("parses the Aircraft layout", async () => {
  mock = detailsMock();
  const d = await new OFACSanctionsClient().getDetails(25512);
  assert.equal(d.layout, "Aircraft");
  assert.equal(d.type, "Aircraft");
  assert.equal(d.entityName, "EP-CFD");
  assert.deepEqual(d.programs, ["IRAN"]);
  assert.ok(d.remarks?.includes("IRAN AIR"));
  assert.ok(d.identifications.some((i) => i.type === "Aircraft Model" && i.id === "F28"));
});

test("throws OFACHTTPError when the details page fails", async () => {
  mock = detailsMock();
  await assert.rejects(
    () => new OFACSanctionsClient().getDetails(1),
    (err) => err instanceof OFACHTTPError && err.status === 404
  );
});
