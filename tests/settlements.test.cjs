const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const model = fs.readFileSync(
    path.join(__dirname, "../features/settlement-model.js"),
    "utf8",
  ),
  service = fs.readFileSync(
    path.join(__dirname, "../hospital-service.js"),
    "utf8",
  );
const KEY = "project-health-hospital-v2";
function setup() {
  const storage = new Map(),
    context = {
      window: {},
      Intl,
      Date,
      JSON,
      Math,
      console,
      Uint8Array,
      TextEncoder,
      Blob,
      crypto: require("node:crypto").webcrypto,
      localStorage: {
        getItem: (k) => storage.get(k) || null,
        setItem: (k, v) => storage.set(k, v),
        removeItem: (k) => storage.delete(k),
      },
    };
  vm.runInNewContext(model, context);
  vm.runInNewContext(service, context);
  const api = context.window.partnerService;
  api.setRole("manager");
  return { api, storage, model: context.window.settlementModel };
}
async function fixture(api, storage, channel = "cash") {
  const data = await api.getData();
  data.appointments = Array.from({ length: 30 }, (_, i) => ({
    id: "demo-" + i,
    reference: "APT-" + i,
    patientId: "PAT-" + i,
    patient: "Fictional patient " + i,
    fee: 500,
    payments: [
      {
        id: "receipt-" + i,
        reference: "TXN-" + i,
        kind: channel,
        amount: 500,
        at: "2026-12-05T04:00:00Z",
        voided: false,
      },
    ],
    history: [],
    documents: [],
  }));
  data.settlements = [];
  data.settlementEvents = [];
  storage.set(KEY, JSON.stringify(data));
  api.syncWorkspace();
  return data;
}
test("document cash example: 30 appointments, 15000 collected, 600 fee and 14400 retained", async () => {
  const { api, storage } = setup();
  await fixture(api, storage);
  let b = api.getSettlements()[0];
  assert.equal(b.count, 30);
  assert.equal(b.gross, 1500000);
  assert.equal(b.fee, 60000);
  assert.equal(b.net, 1440000);
  assert.equal(b.payable, 60000);
  assert.equal(b.status, "pending");
  await assert.rejects(
    api.beginSettlementPreview(b.id, 601, "overpay"),
    /outstanding/,
  );
  await assert.rejects(
    api.beginSettlementPreview(b.id, 0, "zero"),
    /above zero/,
  );
  await assert.rejects(
    api.beginSettlementPreview(b.id, "1.001", "precision"),
    /Invalid payment amount/,
  );
  const first = await api.beginSettlementPreview(b.id, 400, "payment-1");
  assert.equal(api.getSettlements()[0].status, "processing");
  assert.equal(api.getSettlements()[0].outstanding, 60000);
  const duplicate = await api.beginSettlementPreview(b.id, 400, "payment-1");
  assert.equal(first.id, duplicate.id);
  assert.equal(api.getSettlements()[0].events.length, 1);
  await assert.rejects(
    api.beginSettlementPreview(b.id, 200, "other-request"),
    /already processing/,
  );
  await api.resolveSettlementPreview(first.id, "completed");
  await api.resolveSettlementPreview(first.id, "completed");
  b = api.getSettlements()[0];
  assert.equal(b.paid, 40000);
  assert.equal(b.outstanding, 20000);
  assert.equal(b.status, "partial");
  assert.equal(b.events.length, 1);
  const remaining = await api.beginSettlementPreview(b.id, 200, "payment-2");
  await api.resolveSettlementPreview(remaining.id, "completed");
  b = api.getSettlements()[0];
  assert.equal(b.status, "completed");
  assert.equal(b.outstanding, 0);
  assert.equal(b.paid, 60000);
  assert.equal(b.collectionDate, "2026-12-05");
  assert.equal(b.events.length, 2);
  assert.ok(b.events.every((e) => e.confirmedAt && e.reference));
  assert.ok(b.events.every((e) => e.collectionDate === "2026-12-05"));
});
test("online settlements deduct fees and only confirmed partial transfers reduce the balance", async () => {
  const { api, storage } = setup();
  await fixture(api, storage, "online");
  let b = api.getSettlements()[0];
  assert.equal(b.payable, 1440000);
  const transfer = await api.beginSettlementPreview(b.id, 10000, "online-1");
  assert.equal(api.getSettlements()[0].outstanding, 1440000);
  await api.resolveSettlementPreview(transfer.id, "completed");
  b = api.getSettlements()[0];
  assert.equal(b.outstanding, 440000);
  assert.equal(b.status, "partial");
  const failure = await api.beginSettlementPreview(b.id, 4400, "online-2");
  await api.resolveSettlementPreview(failure.id, "failed");
  b = api.getSettlements()[0];
  assert.equal(b.status, "failed");
  assert.equal(b.paid, 1000000);
  assert.equal(b.outstanding, 440000);
  const retry = await api.beginSettlementPreview(b.id, 4400, "online-3");
  await api.resolveSettlementPreview(retry.id, "completed");
  assert.equal(api.getSettlements()[0].status, "completed");
  assert.equal(api.getSettlements()[0].paid, 1440000);
  await assert.rejects(
    api.resolveSettlementPreview(retry.id, "failed"),
    /cannot be changed/,
  );
});
test("cash and online stay separate; failed, voided and duplicate receipts do not create extra fees", async () => {
  const { api, storage } = setup();
  const data = await fixture(api, storage);
  data.appointments[1].payments[0].kind = "online";
  data.appointments[2].payments[0].kind = "failed";
  data.appointments[3].payments[0].voided = true;
  data.appointments.push({
    ...data.appointments[0],
    payments: [
      { ...data.appointments[0].payments[0], id: "duplicate-another-id" },
    ],
  });
  storage.set(KEY, JSON.stringify(data));
  api.syncWorkspace();
  const b = api.getSettlements();
  assert.equal(b.length, 2);
  assert.equal(b.find((b) => b.channel === "cash").count, 27);
  assert.equal(b.find((b) => b.channel === "online").count, 1);
});
test("collection date uses IST and settlement confirmation keeps original receipt date", async () => {
  const { api, storage } = setup();
  const data = await fixture(api, storage);
  data.appointments = data.appointments.slice(0, 1);
  data.appointments[0].payments[0].at = "2026-12-05T20:00:00Z";
  storage.set(KEY, JSON.stringify(data));
  api.syncWorkspace();
  let b = api.getSettlements()[0];
  assert.equal(b.collectionDate, "2026-12-06");
  const first = await api.beginSettlementPreview(b.id, 20, "next-day");
  await api.resolveSettlementPreview(first.id, "completed");
  b = api.getSettlements()[0];
  assert.equal(b.collectionDate, "2026-12-06");
  assert.equal(b.receipts[0].at, "2026-12-05T20:00:00Z");
  assert.ok(!b.events[0].confirmedAt.startsWith("2026-12-05"));
});
test("legacy transfer amounts and references survive the new fee calculation", async () => {
  const { api } = setup();
  const b = api
    .getSettlements()
    .find((b) => b.collectionDate === "2026-11-03" && b.channel === "online");
  assert.equal(b.gross, 200000);
  assert.equal(b.fee, 8000);
  assert.equal(b.payable, 192000);
  assert.equal(b.paid, 100000);
  assert.equal(b.outstanding, 92000);
  const original = b.events.find((e) => e.legacyId === "SET-1103");
  assert.equal(original.reference, "DEMO-TRANSFER-1103");
  assert.equal(original.amount, 100000);
  const pending = b.events.find((e) => e.status === "processing");
  await api.resolveSettlementPreview(pending.id, "completed");
  const updated = api.getSettlements().find((s) => s.id === b.id);
  assert.equal(updated.paid, 150000);
  assert.equal(
    updated.events.find((e) => e.id === pending.id).initiatedAt,
    pending.initiatedAt,
  );
});
test("front desk cannot manage settlement payments or read hospital settlement totals", async () => {
  const { api } = setup();
  api.setRole("frontdesk");
  assert.throws(() => api.getSettlements(), /administrator/);
  await assert.rejects(
    api.beginSettlementPreview("x", 20, "x"),
    /administrator/,
  );
  await assert.rejects(
    api.resolveSettlementPreview("x", "completed"),
    /administrator/,
  );
});
test("cross-tab updates reject stale mutations and prevent duplicate confirmations", async () => {
  const { api, storage } = setup();
  await fixture(api, storage);
  const b = api.getSettlements()[0];
  const event = await api.beginSettlementPreview(b.id, 20, "request");
  const data = JSON.parse(storage.get(KEY));
  data.settlementEvents[0].status = "completed";
  data.settlementEvents[0].confirmedAt = new Date().toISOString();
  data.revision++;
  storage.set(KEY, JSON.stringify(data));
  await assert.rejects(
    api.resolveSettlementPreview(event.id, "completed"),
    /another tab/,
  );
  await api.resolveSettlementPreview(event.id, "completed");
  assert.equal(api.getSettlements()[0].paid, 2000);
  assert.equal(api.getSettlements()[0].events.length, 1);
});
