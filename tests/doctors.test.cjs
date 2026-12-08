const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
function setup() {
  const store = new Map();
  const context = {
    window: {},
    Intl,
    Date,
    JSON,
    Math,
    Uint8Array,
    TextEncoder,
    Blob,
    crypto: require("node:crypto").webcrypto,
    localStorage: {
      getItem: (k) => store.get(k) || null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
  };
  for (const file of ["features/settlement-model.js", "hospital-service.js"])
    vm.runInNewContext(
      fs.readFileSync(path.join(__dirname, "..", file), "utf8"),
      context,
    );
  return context.window.partnerService;
}
const profile = {
  name: "Dr Test Doctor",
  specialization: "General medicine",
  department: "Medicine",
  registrationNumber: "DEMO-123",
  registrationCouncil: "Demo council",
  fee: 500,
  qualifications: [{ degree: "MBBS", college: "Demo College" }],
  photo: "",
};
test("doctor drafts, required credentials, duplicate registration and fee history", async () => {
  const api = setup();
  api.setRole("manager");
  const draft = await api.saveDoctorProfile({ name: "Dr Draft", draft: true });
  assert.equal(draft.active, false);
  await assert.rejects(
    api.updateAffiliation(draft.id, true, "Enable draft"),
    /Complete/,
  );
  await assert.rejects(
    api.saveDoctorProfile({ name: "Incomplete" }),
    /required/,
  );
  const d = await api.saveDoctorProfile(profile);
  assert.equal(d.registrationVerified, false);
  await assert.rejects(
    api.saveDoctorProfile({ ...profile, name: "Duplicate" }),
    /already exists/,
  );
  const old = (await api.getData()).appointments[0].fee;
  await api.saveDoctorProfile({ ...profile, fee: 900 }, d.id);
  assert.equal((await api.getData()).appointments[0].fee, old);
  await api.saveDoctorProfile(
    { ...profile, registrationNumber: "NEW", publishDraft: true },
    draft.id,
  );
  assert.equal(
    (await api.getData()).providers.find((p) => p.id === draft.id).active,
    true,
  );
  await api.updateAffiliation(d.id, false, "Pause before profile edit");
  await api.saveDoctorProfile(
    { ...profile, specialization: "Internal medicine", publishDraft: true },
    d.id,
  );
  assert.equal(
    (await api.getData()).providers.find((p) => p.id === d.id).active,
    false,
  );
});
test("an empty session can change date and time directly", async () => {
  const api = setup();
  api.setRole("manager");
  await api.saveSession(
    {
      doctorId: "d1",
      date: "2026-11-06",
      start: "10:00",
      end: "12:00",
      capacity: 8,
    },
    "s5",
  );
  assert.equal(
    (await api.getData()).sessions.find((s) => s.id === "s5").date,
    "2026-11-06",
  );
});
test("booked change preserves original bookings until every patient agrees", async () => {
  const api = setup();
  api.setRole("manager");
  const original = (await api.getData()).appointments.find(
    (a) => a.id === "a1052",
  );
  await api.proposeSessionChange("s3", {
    date: "2026-11-07",
    start: "10:00",
    end: "12:00",
    capacity: 10,
    reason: "Doctor schedule changed",
  });
  assert.equal(
    (await api.getData()).appointments.find((a) => a.id === "a1052").date,
    original.date,
  );
  await assert.rejects(api.finishSessionChange("s3", true), /every affected/);
  await assert.rejects(
    api.reviewSessionPatient(
      "s3",
      "a1052",
      "accepted",
      "13:00",
      "Patient agreed",
    ),
    /within/,
  );
  await api.reviewSessionPatient(
    "s3",
    "a1052",
    "accepted",
    "10:30",
    "Patient agreed by phone",
  );
  const replacement = await api.finishSessionChange("s3", true);
  const data = await api.getData(),
    a = data.appointments.find((a) => a.id === "a1052");
  assert.equal(a.id, original.id);
  assert.equal(a.fee, original.fee);
  assert.equal(a.date, "2026-11-07");
  assert.equal(a.time, "10:30");
  assert.equal(a.sessionId, replacement.id);
  assert.equal(data.sessions.find((s) => s.id === "s3").date, original.date);
  assert.equal(a.rescheduleHistory.length, 1);
  await assert.rejects(api.finishSessionChange("s3", true), /No pending/);
});
test("availability reports pause bookings, preserve money and create follow-up tasks", async () => {
  const api = setup();
  const before = await api.getData();
  await api.updateDoctorAvailability("s1", {
    kind: "absent",
    reason: "Doctor cannot attend",
  });
  let data = await api.getData();
  assert.equal(data.sessions.find((s) => s.id === "s1").open, false);
  assert.equal(
    JSON.stringify(data.appointments.map((a) => a.payments)),
    JSON.stringify(before.appointments.map((a) => a.payments)),
  );
  assert.equal(
    data.appointments.find((a) => a.id === "a1047").availabilityTask,
    undefined,
  );
  assert.equal(
    data.appointments.find((a) => a.id === "a1043").availabilityTask.state,
    "needs-contact",
  );
  await api.updateDoctorAvailability("s1", {
    kind: "available",
    reason: "Doctor has returned",
  });
  data = await api.getData();
  assert.equal(data.sessions.find((s) => s.id === "s1").open, false);
});
test("front desk can pause and follow up but cannot edit doctor identity or propose booked changes", async () => {
  const api = setup();
  await api.pauseDoctorBookings("s1", "Unexpected delay");
  await assert.rejects(api.saveDoctorProfile(profile), /administrator/);
  await assert.rejects(api.proposeSessionChange("s3", {}), /administrator/);
});
test("offers do not move appointments; accepted alternatives preserve the price and original history", async () => {
  const api = setup();
  await api.updateDoctorAvailability("s1", {
    kind: "absent",
    reason: "Doctor is unavailable",
  });
  await api.updateAvailabilityPatient("a1043", {
    action: "offer-doctor",
    sessionId: "s4",
    time: "10:00",
    note: "Offered alternative doctor",
  });
  assert.equal(
    (await api.getData()).appointments.find((a) => a.id === "a1043").sessionId,
    "s1",
  );
  await assert.rejects(
    api.updateAvailabilityPatient("a1043", {
      action: "accept-offer",
      note: "Agreement missing",
    }),
    /agreement/,
  );
  await api.updateAvailabilityPatient("a1043", {
    action: "accept-offer",
    agreed: true,
    note: "Patient agreed to doctor and time",
  });
  const a = (await api.getData()).appointments.find((a) => a.id === "a1043");
  assert.equal(a.doctorId, "d2");
  assert.equal(a.sessionId, "s4");
  assert.equal(a.fee, 500);
  assert.equal(a.availabilityTask.state, "resolved");
  assert.equal(a.rescheduleHistory.length, 1);
});
test("leave reviews all affected sessions and cancellation requests remain support drafts", async () => {
  const api = setup();
  const changed = await api.updateDoctorAvailability("s1", {
    kind: "leave",
    from: "2026-11-03",
    to: "2026-11-05",
    reason: "Leave reported",
  });
  assert.equal(changed.length, 3);
  await api.updateAvailabilityPatient("a1043", {
    action: "cancel-request",
    note: "Patient requested cancellation",
  });
  const data = await api.getData();
  assert.equal(
    data.appointments.find((a) => a.id === "a1043").visit,
    "not-arrived",
  );
  assert.equal(data.support.at(-1).reference, "APT-1043");
  assert.match(data.support.at(-1).status, /not sent/);
});
const testApi = setup;
test("keeping an original booking requires agreement and restored availability", async () => {
  const api = testApi();
  api.setRole("manager");
  await api.updateDoctorAvailability("s1", {
    kind: "absent",
    reason: "Doctor cannot attend",
  });
  await assert.rejects(
    api.updateAvailabilityPatient("a1043", {
      action: "keep-booking",
      agreed: true,
      note: "Patient can wait",
    }),
    /available/,
  );
  await api.updateDoctorAvailability("s1", {
    kind: "available",
    reason: "Doctor has returned",
  });
  await assert.rejects(
    api.updateAvailabilityPatient("a1043", {
      action: "keep-booking",
      note: "Contact pending",
    }),
    /agreed/,
  );
  const before = (await api.getData()).appointments.find(
    (a) => a.id === "a1043",
  );
  await api.updateAvailabilityPatient("a1043", {
    action: "keep-booking",
    agreed: true,
    note: "Patient agreed by phone to retain the booking",
  });
  const after = (await api.getData()).appointments.find(
    (a) => a.id === "a1043",
  );
  assert.equal(after.availabilityTask.state, "resolved");
  assert.equal(after.sessionId, before.sessionId);
  assert.equal(after.time, before.time);
  assert.equal(after.fee, before.fee);
});
