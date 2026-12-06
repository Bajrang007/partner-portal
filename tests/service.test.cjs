const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(
  path.join(__dirname, "../hospital-service.js"),
  "utf8",
);
function setup() {
  const storage = new Map();
  let fail = false;
  const localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    removeItem: (k) => storage.delete(k),
    setItem: (k, v) => {
      if (fail) throw Error("Storage full");
      storage.set(k, v);
    },
  };
  const context = {
    window: {},
    localStorage,
    console,
    Blob,
    TextEncoder,
    Uint8Array,
    Date,
    JSON,
    Math,
    crypto: require("node:crypto").webcrypto,
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../features/settlement-model.js"),"utf8"), context);
  vm.runInNewContext(source, context);
  return {
    api: context.window.partnerService,
    storage,
    failStorage: () => (fail = true),
  };
}

test("cash after failed online attempt counts once, preserves history, and is reversible with a reason", async () => {
  const { api } = setup();
  let data = await api.getData();
  let a = data.appointments.find((a) => a.id === "a1044");
  assert.equal(api.payment(a), "failed");
  await api.recordCash(a.id, 500);
  await assert.rejects(api.recordCash(a.id, 500), /already recorded/);
  a = (await api.getData()).appointments.find((x) => x.id === a.id);
  assert.equal(api.payment(a), "cash");
  assert.equal(a.payments.filter((p) => p.kind === "failed").length, 1);
  assert.equal(
    a.payments
      .filter((p) => !p.voided && p.kind === "cash")
      .reduce((n, p) => n + p.amount, 0),
    500,
  );
  await assert.rejects(api.voidCash(a.id, "Wrong entry"), /administrator/);
  api.setRole("manager");
  await assert.rejects(api.voidCash(a.id, ""), /required/);
  await api.voidCash(a.id, "Cash was not actually received");
  a = (await api.getData()).appointments.find((x) => x.id === a.id);
  assert.equal(api.payment(a), "failed");
  assert.equal(
    a.payments.filter((p) => p.kind === "cash" && !p.voided).length,
    0,
  );
  assert.ok(a.history.some((h) => h.label.includes("not a refund")));
});
test("visit completion stays independent from money and does not release booking capacity", async () => {
  const { api } = setup();
  const before = await api.getData();
  const count = api.booked(before, "s2");
  await assert.rejects(
    api.updateVisit("a1048", "completed"),
    /no longer available/,
  );
  await api.updateVisit("a1048", "arrived");
  await api.updateVisit("a1048", "completed");
  const after = await api.getData();
  const a = after.appointments.find((a) => a.id === "a1048");
  assert.equal(api.payment(a), "pending");
  assert.equal(api.booked(after, "s2"), count);
  await assert.rejects(
    api.updateVisit("a1048", "completed"),
    /no longer available/,
  );
  await assert.rejects(api.updateVisit("a1052", "arrived"), /visit date/);
});
test("schedule edits protect existing bookings and reject overlaps and invalid capacity", async () => {
  const { api } = setup();
  const s = (await api.getData()).sessions[0];
  await assert.rejects(
    api.saveSession({ ...s, capacity: 15 }, s.id),
    /administrator/,
  );
  api.setRole("manager");
  await assert.rejects(
    api.saveSession({ ...s, capacity: 1 }, s.id),
    /existing bookings/,
  );
  await assert.rejects(
    api.saveSession({ ...s, start: "10:00" }, s.id),
    /has bookings/,
  );
  await assert.rejects(
    api.saveSession({ ...s, capacity: 7.5 }, s.id),
    /whole number/,
  );
  await assert.rejects(api.saveSession({ ...s, capacity: 10 }), /overlapping/);
  await api.saveSession({ ...s, capacity: 15 }, s.id);
  await api.toggleSession(s.id);
  const result = await api.getData();
  assert.equal(result.sessions[0].open, false);
  assert.equal(api.booked(result, s.id), 6);
  api.setRole("frontdesk");
  await assert.rejects(api.toggleSession(s.id), /administrator/);
});
test("online receipts cannot be collected again as cash and future visits cannot be completed by correction", async () => {
  const { api } = setup();
  await assert.rejects(api.recordCash("a1043", 500), /already recorded/);
  await assert.rejects(api.recordCash("a1042", 400), /exact consultation fee/);
  api.setRole("manager");
  await assert.rejects(
    api.correctVisit("a1052", "completed", "Mistaken future date"),
    /future visit/,
  );
});
test("storage failure rolls back the mutation and another tab cannot be overwritten silently", async () => {
  const { api, failStorage } = setup();
  failStorage();
  await assert.rejects(api.recordCash("a1042", 500), /could not save/);
  assert.equal(api.payment((await api.getData()).appointments[0]), "pending");
  const other = setup();
  await other.api.recordCash("a1042", 500);
  const raw = JSON.parse(other.storage.get("project-health-hospital-v2"));
  raw.revision++;
  other.storage.set("project-health-hospital-v2", JSON.stringify(raw));
  await assert.rejects(
    other.api.updateVisit("a1043", "arrived"),
    /another tab/,
  );
});
test("document signatures, categories and upload size are validated before storage", async () => {
  const { api } = setup();
  const bad = {
    size: 12,
    name: "pretend.pdf",
    slice: () => new Blob(["not a pdf"]),
  };
  await assert.rejects(api.addDocument("a1042", bad, "Unknown"), /category/);
  await assert.rejects(
    api.addDocument("a1042", { size: 11 * 1024 * 1024 }, "Lab Reports"),
    /10 MB/,
  );
  await assert.rejects(
    api.addDocument("a1042", bad, "Lab Reports"),
    /not a supported/,
  );
});

test("notification read state is persistent and separate for each role", async () => {
  const { api, storage } = setup();
  await api.markNotificationsRead(["event-1", "event-1"]);
  assert.deepEqual((await api.getData()).notificationRead.u1, ["event-1"]);
  api.setRole("manager");
  await api.markNotificationsRead(["event-2"]);
  const data = await api.getData();
  assert.deepEqual(data.notificationRead.u2, ["event-2"]);
  assert.deepEqual(data.notificationRead.u1, ["event-1"]);
  assert.ok(storage.get("project-health-hospital-v2").includes("event-2"));
});

test("pausing affiliation keeps bookings, protects schedules and records a reason", async () => {
  const { api } = setup();
  await assert.rejects(
    api.updateAffiliation("d1", false, "Doctor unavailable"),
    /administrator/,
  );
  api.setRole("manager");
  const before = await api.getData();
  await api.updateAffiliation("d1", false, "Doctor temporarily unavailable");
  let after = await api.getData();
  assert.equal(after.appointments.length, before.appointments.length);
  assert.equal(after.providers.find((p) => p.id === "d1").active, false);
  assert.equal(
    after.sessions.filter((s) => s.doctorId === "d1" && s.open).length,
    0,
  );
  assert.ok(
    after.audit.some((e) => e.label.includes("Doctor temporarily unavailable")),
  );
  await assert.rejects(api.toggleSession("s1"), /affiliation/);
  await api.updateAffiliation("d1", true, "Doctor available again");
  after = await api.getData();
  assert.equal(after.sessions.find((s) => s.id === "s1").open, false);
});

test("staff and support updates preserve history without pretending to send messages", async () => {
  const { api } = setup();
  api.setRole("manager");
  await assert.rejects(
    api.updateTeam("u2", { name: "Arun", active: false }),
    /current demo operator/,
  );
  await api.updateTeam("u1", {
    name: "Riya Sharma",
    email: "riya@example.test",
    role: "frontdesk",
    active: false,
  });
  const r = await api.addSupport({
    category: "Payment",
    description: "Fictional request",
    phone: "9876543210",
  });
  await api.addSupportMessage(r.id, "Additional information");
  await api.addSupportMessage(r.id, "", true);
  const data = await api.getData();
  assert.equal(
    data.team.find((m) => m.id === "u1").status,
    "Deactivated demo account",
  );
  assert.equal(data.support[0].messages.length, 2);
  assert.match(data.support[0].status, /not sent/);
  assert.match(data.support[0].messages[1].actor, /Simulated/);
  assert.ok(data.audit.length >= 4);
});

test("staff fee changes preserve accepted prices and new activity has the right operator", async () => {
  const { api } = setup();
  api.selectStaff("u2");
  await api.setDoctorFee("d1", 700);
  await api.recordCash("a1044", 500);
  const data = await api.getData();
  assert.equal(data.providers.find((d) => d.id === "d1").fee, 700);
  assert.equal(
    data.appointments.find((a) => a.id === "a1044").payments.at(-1).actor,
    "Arun Mehta",
  );
});
const registration = {
  hospital: "Test Hospital",
  city: "Mysuru",
  address: "10 Test Road",
  phone: "9000000000",
  name: "Test Administrator",
  email: "admin@hospital.test",
  loginId: "test.admin",
  password: "Preview123!",
  confirmPassword: "Preview123!",
};
test("hospital registration owns credentials, requires preview approval and isolates hospital records", async () => {
  const { api, storage } = setup();
  await assert.rejects(
    api.registerHospital({ ...registration, confirmPassword: "wrong" }),
    /do not match/,
  );
  await api.registerHospital(registration);
  assert.ok(
    ![...storage.values()].some((value) => value.includes("Preview123!")),
    "plaintext passwords are not saved",
  );
  await assert.rejects(
    api.registerHospital({ ...registration, loginId: "another" }),
    /already in use/,
  );
  await assert.rejects(
    api.signIn("test.admin", "Wrong123!"),
    /Check your login/,
  );
  assert.equal((await api.signIn("TEST.ADMIN", "Preview123!")).pending, true);
  await api.previewApproval();
  const key = api.workspaceKey();
  let own = await api.getData();
  assert.equal(own.facility.name, registration.hospital);
  assert.equal(own.appointments.length, 0);
  assert.equal(own.team.length, 1);
  assert.equal(own.team[0].credential, undefined);
  await assert.rejects(api.reset(), /only in the demonstration hospital/);
  await api.signIn("admin@example.test", "Demo123!");
  assert.notEqual(api.workspaceKey(), key);
  assert.equal((await api.getData()).appointments.length, 12);
  await api.signIn("test.admin", "Preview123!");
  assert.equal(api.workspaceKey(), key);
  assert.equal((await api.getData()).appointments.length, 0);
});
test("hospital-created staff must choose a new password, can sign in again and lose access when deactivated", async () => {
  const { api } = setup();
  await api.registerHospital(registration);
  await api.previewApproval();
  const key = api.workspaceKey(),
    admin = api.operator().id;
  const staff = await api.addTeam({
    name: "Test Reception",
    email: "reception@hospital.test",
    loginId: "test.reception",
    role: "frontdesk",
    password: "Initial123!",
    confirmPassword: "Initial123!",
  });
  assert.equal(staff.mustChangePassword, true);
  await assert.rejects(
    api.addTeam({
      name: "Duplicate",
      email: "admin@example.test",
      loginId: "duplicate",
      role: "frontdesk",
      password: "Initial123!",
      confirmPassword: "Initial123!",
    }),
    /already in use/,
  );
  const result = await api.signIn("test.reception", "Initial123!");
  assert.equal(result.member.mustChangePassword, true);
  await assert.rejects(
    api.changeInitialPassword("Initial123!", "Initial123!"),
    /different password/,
  );
  await assert.rejects(
    api.changeInitialPassword("NewPassword123!", "mismatch"),
    /do not match/,
  );
  await api.changeInitialPassword("NewPassword123!", "NewPassword123!");
  await assert.rejects(
    api.signIn("test.reception", "Initial123!"),
    /Check your login/,
  );
  assert.equal(
    (await api.signIn("test.reception", "NewPassword123!")).member
      .mustChangePassword,
    false,
  );
  assert.equal(api.allowed("schedule"), false);
  await assert.rejects(api.addTeam({}), /administrator/);
  api.restoreWorkspace(key, admin);
  await api.updateTeam(staff.id, {
    name: staff.name,
    email: staff.email,
    role: "frontdesk",
    active: false,
  });
  await assert.rejects(
    api.signIn("test.reception", "NewPassword123!"),
    /Check your login/,
  );
});
