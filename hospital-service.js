/* Local adapter. Replace this boundary with the shared authenticated API before production. */
(() => {
  "use strict";
  const DEFAULT_KEY = "project-health-hospital-v2";
  let KEY = DEFAULT_KEY;
  const DAY = "2026-11-03";
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const uid = (prefix) =>
    prefix +
    "_" +
    (globalThis.crypto?.randomUUID?.() ||
      Date.now() + "_" + Math.random().toString(36).slice(2));
  const now = () => new Date().toISOString();
  const categories = [
    "Doctor Prescription",
    "Lab Reports",
    "Hospital Bills",
    "Lab Bills",
  ];
  const rows = [
    [
      "1042",
      "Ravi Kumar",
      23,
      "Male",
      "Muzaffarpur",
      "09:00",
      "d2",
      "arrived",
      "pending",
    ],
    [
      "1043",
      "Meera Shah",
      34,
      "Female",
      "Indiranagar",
      "09:15",
      "d1",
      "not-arrived",
      "online",
    ],
    [
      "1044",
      "Kabir Rao",
      42,
      "Male",
      "Domlur",
      "09:30",
      "d1",
      "not-arrived",
      "failed",
    ],
    [
      "1045",
      "Nisha Patel",
      28,
      "Female",
      "Whitefield",
      "10:00",
      "d2",
      "completed",
      "cash",
    ],
    [
      "1046",
      "Aman Singh",
      51,
      "Male",
      "Indiranagar",
      "10:15",
      "d1",
      "arrived",
      "online",
    ],
    [
      "1047",
      "Ishita Bose",
      30,
      "Female",
      "Ulsoor",
      "10:30",
      "d1",
      "completed",
      "online",
    ],
    [
      "1048",
      "Dev Malhotra",
      62,
      "Male",
      "Domlur",
      "11:00",
      "d2",
      "not-arrived",
      "pending",
    ],
    [
      "1049",
      "Sara Ali",
      25,
      "Female",
      "Indiranagar",
      "11:15",
      "d1",
      "not-arrived",
      "online",
    ],
    [
      "1050",
      "Arjun Nair",
      37,
      "Male",
      "Bengaluru",
      "11:30",
      "d2",
      "completed",
      "cash",
    ],
    [
      "1051",
      "Priya Das",
      46,
      "Female",
      "Ulsoor",
      "12:00",
      "d1",
      "not-arrived",
      "pending",
    ],
    [
      "1052",
      "Rohan Sen",
      29,
      "Male",
      "Bengaluru",
      "09:00",
      "d1",
      "not-arrived",
      "pending",
    ],
    [
      "1053",
      "Ananya Roy",
      33,
      "Female",
      "Domlur",
      "09:30",
      "d2",
      "not-arrived",
      "online",
    ],
  ];
  function seed() {
    return {
      schema: 2,
      revision: 0,
      facility: {
        id: "HOSP-001",
        name: "Cityline Health Centre",
        branch: "Indiranagar",
        address: "12, 2nd Main Road, Indiranagar, Bengaluru",
        phone: "+91 80 4567 8900",
        email: "appointments@cityline.example.test",
        instructions:
          "Please visit the ground-floor reception and bring your previous reports.",
      },
      providers: [
        {
          id: "d1",
          name: "Dr. Ayesha Khan",
          department: "General medicine",
          active: true,
        },
        {
          id: "d2",
          name: "Dr. Nikhil Verma",
          department: "Orthopaedics",
          active: true,
        },
      ],
      sessions: [
        {
          id: "s1",
          doctorId: "d1",
          date: DAY,
          start: "09:00",
          end: "13:00",
          capacity: 12,
          open: true,
        },
        {
          id: "s2",
          doctorId: "d2",
          date: DAY,
          start: "09:00",
          end: "13:00",
          capacity: 8,
          open: true,
        },
        {
          id: "s3",
          doctorId: "d1",
          date: "2026-11-04",
          start: "09:00",
          end: "13:00",
          capacity: 12,
          open: true,
        },
        {
          id: "s4",
          doctorId: "d2",
          date: "2026-11-04",
          start: "09:00",
          end: "13:00",
          capacity: 8,
          open: true,
        },
        {
          id: "s5",
          doctorId: "d1",
          date: "2026-11-05",
          start: "14:00",
          end: "17:00",
          capacity: 8,
          open: false,
        },
      ],
      appointments: rows.map((r, i) => {
        const date = i > 9 ? "2026-11-04" : DAY;
        const events = [];
        if (r[8] === "online" || r[8] === "cash")
          events.push({
            id: "pay_" + r[0],
            kind: r[8],
            amount: 500,
            at: date + "T03:00:00Z",
            actor:
              r[8] === "online" ? "Payment system (sample)" : "Riya Sharma",
            reference: r[8] === "online" ? "TXN-" + r[0] : "CASH-" + r[0],
            voided: false,
          });
        if (r[8] === "failed")
          events.push({
            id: "fail_" + r[0],
            kind: "failed",
            amount: 500,
            at: date + "T03:00:00Z",
            actor: "Payment system (sample)",
            reference: "TXN-" + r[0],
            voided: false,
          });
        return {
          id: "a" + r[0],
          reference: "APT-" + r[0],
          patientId: "PT-" + (20418 + i),
          patient: r[1],
          age: r[2],
          gender: r[3],
          location: r[4],
          phone: "+91 98••• " + (4102 + i),
          date,
          time: r[5],
          doctorId: r[6],
          sessionId:
            i > 9 ? (r[6] === "d1" ? "s3" : "s4") : r[6] === "d1" ? "s1" : "s2",
          visit: r[7],
          fee: 500,
          payments: events,
          documents: [],
          history: [
            {
              at: date + "T02:00:00Z",
              label: "Confirmed booking received from patient app",
              actor: "Platform (sample)",
            },
            ...(r[7] !== "not-arrived"
              ? [
                  {
                    at: date + "T03:30:00Z",
                    label:
                      r[7] === "completed"
                        ? "Consultation marked completed"
                        : "Arrival verified",
                    actor: "Riya Sharma",
                  },
                ]
              : []),
          ],
        };
      }),
      settlements: [
        {
          id: "SET-1103",
          paymentIds: ["pay_1043", "pay_1046"],
          status: "completed",
          amount: 1000,
          at: DAY + "T07:00:00Z",
          reference: "DEMO-TRANSFER-1103",
        },
        {
          id: "SET-1104",
          paymentIds: ["pay_1047"],
          status: "processing",
          amount: 500,
          at: DAY + "T08:00:00Z",
          reference: null,
        },
      ],
      team: [
        {
          id: "u1",
          name: "Riya Sharma",
          role: "Front desk",
          status: "Active demo account",
        },
        {
          id: "u2",
          name: "Arun Mehta",
          role: "Hospital administrator",
          status: "Active demo account",
        },
      ],
      support: [],
      audit: [],
    };
  }
  let storageMessage = "";
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      const parsed = JSON.parse(raw);
      if (
        parsed.schema !== 2 ||
        !Array.isArray(parsed.appointments) ||
        !Array.isArray(parsed.sessions)
      )
        throw Error("Invalid data");
      return parsed;
    } catch {
      storageMessage =
        "Saved demo data could not be read. A fresh sample is shown; use Reset demo in settings to replace it.";
      return seed();
    }
  }

  const PARTNER_INDEX = "project-health-partners-v1";
  let pendingPartner = null;

  function workspaceKeys() {
    const keys = JSON.parse(localStorage.getItem(PARTNER_INDEX) || "[]");
    return [DEFAULT_KEY, ...keys];
  }
  function workspaceData(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : key === DEFAULT_KEY ? seed() : null;
  }
  function identifiers(member) {
    return [member.loginId, member.email, demoEmails[member.id]]
      .filter(Boolean)
      .map((value) => value.toLowerCase());
  }
  function ensureUniqueLogin(loginId, email = "", exceptId = null) {
    const candidates = [loginId, email]
      .filter(Boolean)
      .map((value) => value.toLowerCase());
    for (const key of workspaceKeys()) {
      if (
        workspaceData(key)?.team.some(
          (member) =>
            !(key === KEY && member.id === exceptId) &&
            identifiers(member).some((id) => candidates.includes(id)),
        )
      )
        throw Error(
          "This login ID or email is already in use. Choose another.",
        );
    }
  }
  function validLogin(value) {
    const login = text(value, "Login ID", 80);
    if (!/^[a-zA-Z0-9._@+-]{3,80}$/.test(login))
      throw Error(
        "Use 3–80 letters, numbers, dots, underscores or @ in the login ID.",
      );
    return login;
  }
  async function makeCredential(password, salt) {
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      throw Error("Use a password with 8–128 characters.");
    const bytes = salt
      ? new Uint8Array(salt)
      : crypto.getRandomValues(new Uint8Array(16));
    const material = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derived = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: bytes, iterations: 100000, hash: "SHA-256" },
      material,
      256,
    );
    return {
      salt: Array.from(bytes),
      hash: Array.from(new Uint8Array(derived))
        .map((n) => n.toString(16).padStart(2, "0"))
        .join(""),
    };
  }
  async function passwordMatches(member, password) {
    if (!member.credential)
      return ["u1", "u2"].includes(member.id) && password === "Demo123!";
    if (password.length < 8 || password.length > 128) return false;
    return (
      (await makeCredential(password, member.credential.salt)).hash ===
      member.credential.hash
    );
  }
  function loadWorkspace(key) {
    if (!workspaceKeys().includes(key))
      throw Error("Hospital workspace unavailable.");
    const next = workspaceData(key);
    if (!next) throw Error("Hospital workspace unavailable.");
    KEY = key;
    db = next;
    lastRaw = localStorage.getItem(KEY);
    storageMessage = "";
  }
  function publicMember(member) {
    const { credential, ...visible } = member;
    return { ...visible, email: member.email || demoEmails[member.id] || "" };
  }
  let db = read();
  function audit(data, label, resource, category = "settings") {
    data.audit.push({
      id: uid("event"),
      at: now(),
      label,
      resource,
      category,
      actor: actor(),
      result: "Saved locally",
    });
  }
  const roleLabels = {
    frontdesk: "Front desk",
    manager: "Hospital administrator",
  };
  const demoEmails = {
    u1: "reception@example.test",
    u2: "admin@example.test",
  };
  let staffId = "u1";
  function accounts() {
    return db.team.filter((m) => m.role !== "Finance").map(publicMember);
  }
  function operator() {
    return accounts().find((m) => m.id === staffId) || {};
  }
  function allowed(task) {
    const m = operator();
    if (!m.status?.startsWith("Active")) return false;
    if (role === "manager") return true;
    if (role !== "frontdesk") return false;
    return (
      m.permissions?.[task] ?? ["visit", "documents", "cash"].includes(task)
    );
  }
  function requireTask(task) {
    if (!allowed(task))
      throw Error("Your account does not have permission for this action.");
  }
  function actor() {
    return operator().name + " · " + roleLabels[role];
  }
  let lastRaw;
  try {
    lastRaw = localStorage.getItem(KEY);
  } catch {
    lastRaw = null;
  }
  let role = "frontdesk";
  function manager() {
    if (role !== "manager" || !operator().status?.startsWith("Active"))
      throw Error("Hospital administrator access is required.");
  }
  function transact(fn) {
    if (!operator().status?.startsWith("Active"))
      throw Error("Sign in with an active staff account.");
    const current = localStorage.getItem(KEY);
    if (current !== lastRaw) {
      db = read();
      lastRaw = current;
      throw Error(
        "This demo changed in another tab. Review the refreshed data and try again.",
      );
    }
    const next = clone(db);
    const result = fn(next);
    next.revision++;
    try {
      const raw = JSON.stringify(next);
      localStorage.setItem(KEY, raw);
      lastRaw = raw;
    } catch {
      throw Error(
        "The browser could not save this change. Free storage or allow local storage, then retry.",
      );
    }
    db = next;
    return clone(result ?? next);
  }
  function appointment(data, id) {
    const a = data.appointments.find((x) => x.id === id);
    if (!a) throw Error("Appointment not found.");
    return a;
  }
  function history(a, label) {
    a.history.push({ at: now(), label, actor: actor() });
  }
  function payment(a) {
    const paid = a.payments.find(
      (p) => !p.voided && ["cash", "online"].includes(p.kind),
    );
    return paid
      ? paid.kind
      : a.payments.some((p) => p.kind === "failed" && !p.voided)
        ? "failed"
        : "pending";
  }
  function booked(data, id) {
    return data.appointments.filter(
      (a) => a.sessionId === id && a.visit !== "cancelled",
    ).length;
  }
  function text(value, label, max = 600) {
    value = String(value || "").trim();
    if (!value) throw Error(label + " is required.");
    if (value.length > max) throw Error(label + " is too long.");
    return value;
  }
  let filesDB;
  function openFiles() {
    if (!filesDB)
      filesDB = new Promise((resolve, reject) => {
        const req = indexedDB.open("project-health-demo-files", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("files");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () =>
          reject(Error("Local file storage is unavailable in this browser."));
      });
    return filesDB;
  }
  async function fileStore(mode, key, value) {
    const d = await openFiles();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(
        "files",
        mode === "get" ? "readonly" : "readwrite",
      );
      const s = tx.objectStore("files");
      const r =
        mode === "get"
          ? s.get(key)
          : mode === "put"
            ? s.put(value, key)
            : s.delete(key);
      tx.oncomplete = () => resolve(r.result);
      tx.onerror = () => reject(Error("The local file could not be saved."));
      tx.onabort = () => reject(Error("Local file storage was interrupted."));
    });
  }
  window.partnerService = {
    DAY,
    categories,
    accounts,
    operator,
    allowed,
    workspaceKey: () => KEY,
    async registerHospital(payload) {
      const loginId = validLogin(payload.loginId);
      const email = text(payload.email, "Work email", 150);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw Error("Enter a valid work email.");
      if (payload.password !== payload.confirmPassword)
        throw Error("The passwords do not match.");
      ensureUniqueLogin(loginId, email);
      const credential = await makeCredential(payload.password);
      ensureUniqueLogin(loginId, email);
      const hospitalId = uid("hospital");
      const key = DEFAULT_KEY + "-" + hospitalId;
      const data = {
        schema: 2,
        revision: 0,
        facility: {
          id: hospitalId,
          name: text(payload.hospital, "Hospital name", 150),
          branch: text(payload.city, "City", 100),
          address: text(payload.address, "Address", 300),
          phone: text(payload.phone, "Contact number", 30),
          email,
          instructions: "",
          partnerStatus: "pending",
        },
        providers: [],
        sessions: [],
        appointments: [],
        settlements: [],
        support: [],
        audit: [],
        team: [
          {
            id: uid("admin"),
            name: text(payload.name, "Administrator name", 100),
            email,
            loginId,
            role: roleLabels.manager,
            status: "Active local account",
            credential,
          },
        ],
      };
      const digits = data.facility.phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15)
        throw Error("Enter a contact number with 10–15 digits.");
      const existing = JSON.parse(localStorage.getItem(PARTNER_INDEX) || "[]");
      localStorage.setItem(key, JSON.stringify(data));
      try {
        localStorage.setItem(PARTNER_INDEX, JSON.stringify([...existing, key]));
      } catch (error) {
        localStorage.removeItem(key);
        throw error;
      }
      pendingPartner = { key, id: data.team[0].id };
      return { loginId, status: "pending" };
    },
    async signIn(loginId, password) {
      pendingPartner = null;
      const query = String(loginId).trim().toLowerCase();
      for (const key of workspaceKeys()) {
        const data = workspaceData(key);
        const member = data?.team.find(
          (m) => m.role !== "Finance" && identifiers(m).includes(query),
        );
        if (!member || !member.status.startsWith("Active")) continue;
        if (!(await passwordMatches(member, password))) break;
        if (data.facility.partnerStatus === "pending") {
          pendingPartner = { key, id: member.id };
          return { pending: true };
        }
        loadWorkspace(key);
        this.selectStaff(member.id);
        return { member: publicMember(member) };
      }
      throw Error("Check your login ID and password, then try again.");
    },
    async previewApproval() {
      if (!pendingPartner) throw Error("Sign in to view your application.");
      const { key, id } = pendingPartner;
      const data = workspaceData(key);
      if (!data || data.facility.partnerStatus !== "pending")
        throw Error("This application has already changed. Sign in again.");
      data.facility.partnerStatus = "active-demo";
      data.audit.push({
        id: uid("event"),
        at: now(),
        label: "Approval simulated in local preview",
        actor: "Local preview",
        category: "settings",
        resource: data.facility.id,
      });
      data.revision++;
      localStorage.setItem(key, JSON.stringify(data));
      pendingPartner = null;
      loadWorkspace(key);
      this.selectStaff(id);
      return operator();
    },
    async changeInitialPassword(password, confirm) {
      if (password !== confirm) throw Error("The passwords do not match.");
      const member = db.team.find((m) => m.id === staffId);
      if (!member?.mustChangePassword)
        throw Error("Password update unavailable.");
      if (await passwordMatches(member, password))
        throw Error("Choose a different password from the initial one.");
      const credential = await makeCredential(password);
      return transact((data) => {
        const current = data.team.find((m) => m.id === staffId);
        current.credential = credential;
        current.mustChangePassword = false;
        audit(data, "Initial password changed", staffId, "staff");
        return publicMember(current);
      });
    },
    restoreWorkspace(key, id) {
      loadWorkspace(key || DEFAULT_KEY);
      this.selectStaff(id);
      return operator();
    },
    demoAccounts() {
      return workspaceData(DEFAULT_KEY)
        .team.filter(
          (m) => ["u1", "u2"].includes(m.id) && m.status.startsWith("Active"),
        )
        .map(publicMember);
    },
    selectStaff(id) {
      if (db.facility.partnerStatus === "pending")
        throw Error("This hospital application is awaiting approval.");
      const member = accounts().find(
        (m) => m.id === id && m.status.startsWith("Active"),
      );
      if (!member) throw Error("This staff account is unavailable.");
      staffId = id;
      role = Object.keys(roleLabels).find(
        (key) => roleLabels[key] === member.role,
      );
      return role;
    },
    clearStaff() {
      staffId = null;
      role = null;
    },
    setRole(value) {
      this.selectStaff({ manager: "u2", frontdesk: "u1" }[value] || "u1");
    },
    async getData() {
      const data = {
        ...clone(db),
        team: accounts(),
        notificationRead: clone(db.notificationRead || {}),
        storageMessage,
      };
      return data;
    },
    payment,
    booked,
    getSettlements() {
      manager();
      return clone(window.settlementModel.records(db));
    },
    syncWorkspace() {
      const id = staffId;
      loadWorkspace(KEY);
      this.selectStaff(id);
    },
    async beginSettlementPreview(id, amount, requestKey) {
      manager();
      const amountPaise = window.settlementModel.paise(amount);
      if (!requestKey || typeof requestKey !== "string")
        throw Error("A payment request reference is required.");
      return transact((data) => {
        data.settlementEvents ||= [];
        const existing = data.settlementEvents.find(
          (e) => e.requestKey === requestKey,
        );
        if (existing) {
          if (existing.settlementId !== id || existing.amount !== amountPaise)
            throw Error(
              "This request reference was already used for another amount.",
            );
          return existing;
        }
        const batch = window.settlementModel
          .records(data)
          .find((b) => b.id === id);
        if (!batch) throw Error("Settlement unavailable. Refresh the page.");
        if (batch.processing)
          throw Error(
            "A payment or transfer is already processing. Wait for its confirmation before retrying.",
          );
        if (amountPaise < 1 || amountPaise > batch.outstanding)
          throw Error(
            "Enter an amount above zero and no greater than the outstanding balance.",
          );
        const event = {
          id: uid("settle"),
          requestKey,
          settlementId: id,
          channel: batch.channel,
          collectionDate: batch.collectionDate,
          amount: amountPaise,
          status: "processing",
          initiatedAt: now(),
          confirmedAt: null,
          reference: null,
          source: "Local simulation",
          actor: actor(),
        };
        data.settlementEvents.push(event);
        audit(data, "Settlement simulation started · " + id, id, "payments");
        return event;
      });
    },
    async resolveSettlementPreview(id, outcome) {
      manager();
      if (!["completed", "failed"].includes(outcome))
        throw Error("Choose a valid preview outcome.");
      return transact((data) => {
        let event = (data.settlementEvents || []).find((e) => e.id === id);
        if (!event) {
          const batch = window.settlementModel
            .records(data)
            .find((b) => b.events.some((e) => e.id === id));
          const old = batch?.events.find((e) => e.id === id);
          if (old?.legacyId) {
            const legacy = data.settlements.find((s) => s.id === old.legacyId);
            if (legacy.status !== "processing") {
              if (legacy.status === outcome) return old;
              throw Error("A confirmed outcome cannot be changed.");
            }
            if (outcome === "completed" && old.amount > batch.outstanding)
              throw Error(
                "The payable amount changed. Simulate failure before retrying.",
              );
            legacy.status = outcome;
            legacy.confirmedAt = now();
            legacy.reference =
              outcome === "completed"
                ? uid("DEMO-TRANSFER")
                : uid("DEMO-FAILED");
            audit(
              data,
              "Earlier preview transfer " + outcome,
              old.settlementId,
              "payments",
            );
            return {
              ...old,
              status: outcome,
              confirmedAt: legacy.confirmedAt,
              reference: legacy.reference,
            };
          }
          throw Error("Payment preview unavailable.");
        }
        if (event.status !== "processing") {
          if (event.status === outcome) return event;
          throw Error("A confirmed outcome cannot be changed.");
        }
        if (outcome === "completed") {
          const batch = window.settlementModel
            .records(data)
            .find((b) => b.id === event.settlementId);
          if (event.amount > batch.outstanding)
            throw Error(
              "The payable amount changed. Simulate failure, then generate a new payment request.",
            );
        }
        event.status = outcome;
        event.confirmedAt = now();
        event.reference = uid(
          outcome === "completed" ? "DEMO-CONFIRMED" : "DEMO-FAILED",
        );
        audit(
          data,
          "Settlement simulation " + outcome + " · " + event.settlementId,
          event.settlementId,
          "payments",
        );
        return event;
      });
    },
    async updateVisit(id, next, reason = "") {
      requireTask("visit");
      return transact((data) => {
        const a = appointment(data, id);
        const allowed = { "not-arrived": ["arrived"], arrived: ["completed"] };
        if (!(allowed[a.visit] || []).includes(next))
          throw Error("This visit action is no longer available.");
        if (a.date > DAY)
          throw Error(
            "Arrival can only be recorded on the visit date or later.",
          );
        a.visit = next;
        history(
          a,
          next === "arrived"
            ? "Patient arrival verified"
            : "Consultation marked completed",
        );
        return a;
      });
    },
    async correctVisit(id, next, reason) {
      manager();
      reason = text(reason, "Correction reason");
      if (!["not-arrived", "arrived", "completed"].includes(next))
        throw Error("Invalid visit status.");
      return transact((data) => {
        const a = appointment(data, id);
        if (a.date > DAY && next !== "not-arrived")
          throw Error("A future visit cannot be marked arrived or completed.");
        if (a.visit === next) throw Error("Choose a different visit status.");
        const previous = a.visit;
        a.visit = next;
        history(
          a,
          "Visit correction: " + previous + " → " + next + " · " + reason,
        );
        return a;
      });
    },
    async recordCash(id, amount) {
      requireTask("cash");
      return transact((data) => {
        const a = appointment(data, id);
        if (["online", "cash"].includes(payment(a)))
          throw Error("Payment is already recorded. Do not collect it again.");
        if (["cancelled", "no-show"].includes(a.visit))
          throw Error("Cash cannot be recorded for this visit status.");
        if (Number(amount) !== a.fee)
          throw Error("This demo supports the exact consultation fee only.");
        a.payments.push({
          id: uid("cash"),
          kind: "cash",
          platformFeePaise: window.settlementModel.FEE,
          amount: a.fee,
          at: now(),
          actor: operator().name,
          reference: uid("receipt"),
          voided: false,
        });
        history(a, "Cash received · ₹" + a.fee);
        return a;
      });
    },
    async voidCash(id, reason) {
      manager();
      reason = text(reason, "Correction reason");
      return transact((data) => {
        const a = appointment(data, id);
        const p = a.payments.find((p) => p.kind === "cash" && !p.voided);
        if (!p) throw Error("There is no current cash receipt to correct.");
        p.voided = true;
        p.voidReason = reason;
        p.voidedAt = now();
        history(a, "Incorrect cash entry voided (not a refund) · " + reason);
        return a;
      });
    },
    async saveSession(payload, id = null) {
      if (!allowed("schedule")) manager();
      return transact((data) => {
        const doctor = data.providers.find(
          (p) => p.id === payload.doctorId && p.active,
        );
        if (!doctor) throw Error("Select an active doctor.");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date) || payload.date < DAY)
          throw Error("Choose the demo date or a future date.");
        if (
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.start) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.end) ||
          payload.start >= payload.end
        )
          throw Error("End time must be after start time.");
        const capacity = Number(payload.capacity);
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200)
          throw Error("Capacity must be a whole number between 1 and 200.");
        let s = data.sessions.find((s) => s.id === id);
        if (id && !s) throw Error("Session not found.");
        const count = id ? booked(data, id) : 0;
        if (
          s &&
          (s.date < DAY ||
            s.replacementId ||
            s.changeRequest?.status === "pending")
        )
          throw Error(
            "Historical, replaced or pending-review sessions cannot be edited here.",
          );
        if (capacity < count)
          throw Error(
            "Capacity cannot be below " + count + " existing bookings.",
          );
        if (
          count &&
          ["date", "start", "end", "doctorId"].some((k) => payload[k] !== s[k])
        )
          throw Error(
            "This session has bookings. Use the proposed-change review to coordinate new dates or times.",
          );
        if (
          data.sessions.some(
            (x) =>
              x.id !== id &&
              x.doctorId === payload.doctorId &&
              x.date === payload.date &&
              payload.start < x.end &&
              payload.end > x.start,
          )
        )
          throw Error("This doctor already has an overlapping session.");
        const fields = {
          doctorId: payload.doctorId,
          date: payload.date,
          start: payload.start,
          end: payload.end,
          capacity,
        };
        if (s) Object.assign(s, fields);
        else {
          s = { id: uid("session"), ...fields, open: true };
          data.sessions.push(s);
        }
        audit(data, "Schedule saved for " + doctor.name, s.id, "schedule");
        return s;
      });
    },
    async toggleSession(id, reason = "") {
      if (!allowed("schedule")) manager();
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id);
        if (!s) throw Error("Session not found.");
        if (!s.open) {
          if (!data.providers.find((p) => p.id === s.doctorId)?.active)
            throw Error(
              "Activate the hospital affiliation before reopening bookings.",
            );
        }
        if (
          !s.open &&
          (s.changeRequest?.status === "pending" ||
            s.replacementId ||
            ["absent", "leave"].includes(s.availability?.kind))
        )
          throw Error(
            "Resolve the schedule change or mark the doctor available before reopening.",
          );
        s.open = !s.open;
        s.pauseReason = s.open ? "" : String(reason).trim();
        audit(
          data,
          (s.open ? "Reopened" : "Paused") +
            " session" +
            (reason ? " · " + String(reason).trim() : ""),
          id,
          "schedule",
        );
        return s;
      });
    },
    async addDocument(id, file, category) {
      requireTask("documents");
      if (!categories.includes(category))
        throw Error("Choose a document category.");
      if (!file || file.size === 0 || file.size > 10 * 1024 * 1024)
        throw Error("Choose a non-empty PDF, JPG or PNG up to 10 MB.");
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const type =
        bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70
          ? "application/pdf"
          : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
            ? "image/jpeg"
            : bytes[0] === 137 &&
                bytes[1] === 80 &&
                bytes[2] === 78 &&
                bytes[3] === 71
              ? "image/png"
              : null;
      if (!type) throw Error("This file is not a supported PDF, JPG or PNG.");
      const a = appointment(db, id);
      if (
        a.documents.some(
          (d) => !d.withdrawn && d.name === file.name && d.size === file.size,
        )
      )
        throw Error("This file is already attached to this visit.");
      const document = {
        id: uid("doc"),
        name: file.name,
        size: file.size,
        type,
        category,
        at: now(),
        actor: operator().name,
        withdrawn: false,
      };
      await fileStore("put", document.id, new Blob([file], { type }));
      try {
        return transact((data) => {
          const a = appointment(data, id);
          a.documents.push(document);
          history(
            a,
            "Document added locally · " + category + " · " + file.name,
          );
          return document;
        });
      } catch (e) {
        await fileStore("delete", document.id).catch(() => {});
        throw e;
      }
    },
    async expectDocument(id, category) {
      requireTask("documents");
      if (!categories.includes(category))
        throw Error("Choose a valid category.");
      return transact((data) => {
        const visit = appointment(data, id);
        visit.expectedDocuments ||= [];
        if (visit.expectedDocuments.includes(category))
          throw Error("This category is already expected.");
        visit.expectedDocuments.push(category);
        history(visit, "Document expected · " + category);
      });
    },
    async getFile(id, docId) {
      requireTask("documents");
      const a = appointment(db, id);
      if (!a.documents.some((d) => d.id === docId && !d.withdrawn))
        throw Error("Document is not available.");
      const blob = await fileStore("get", docId);
      if (!blob)
        throw Error(
          "The local file is missing. Upload it again from the original.",
        );
      return blob;
    },
    async withdrawDocument(id, docId, reason) {
      requireTask("documents");
      reason = text(reason, "Withdrawal reason");
      return transact((data) => {
        const a = appointment(data, id);
        const d = a.documents.find((d) => d.id === docId && !d.withdrawn);
        if (!d) throw Error("Document is not available.");
        d.withdrawn = true;
        d.reason = reason;
        history(a, "Document withdrawn · " + d.name + " · " + reason);
        return d;
      });
    },
    async finishSetup() {
      manager();
      return transact((data) => {
        data.facility.setupReviewed = true;
        audit(data, "Hospital setup reviewed", data.facility.id);
      });
    },
    async saveFacility(payload) {
      manager();
      return transact((data) => {
        for (const k of ["name", "address", "phone", "email"])
          data.facility[k] = text(payload[k], k, 200);
        data.facility.instructions = String(payload.instructions || "")
          .trim()
          .slice(0, 600);
        audit(data, "Hospital information updated", data.facility.id);
        return data.facility;
      });
    },
    async saveDoctorProfile(payload, id = null) {
      manager();
      return transact((data) => {
        const existing = id ? data.providers.find((p) => p.id === id) : null;
        if (id && !existing) throw Error("Doctor profile not found.");
        const draft = payload.draft === true;
        if (draft && existing?.active)
          throw Error(
            "An active doctor profile cannot be changed into a draft.",
          );
        const fields = {
          name: text(payload.name, "Doctor name", 100),
          specialization: String(payload.specialization || "").trim(),
          department: String(payload.department || "").trim(),
          registrationNumber: String(payload.registrationNumber || "").trim(),
          registrationCouncil: String(payload.registrationCouncil || "").trim(),
          qualifications: (payload.qualifications || [])
            .map((q) => ({
              degree: String(q.degree || "").trim(),
              college: String(q.college || "").trim(),
            }))
            .filter((q) => q.degree || q.college),
          photo: payload.photo || "",
          profileStatus: draft ? "draft" : "ready",
          registrationVerified: false,
        };
        for (const key of [
          "specialization",
          "department",
          "registrationNumber",
          "registrationCouncil",
        ]) {
          if (!draft)
            fields[key] = text(
              fields[key],
              key.replace(/([A-Z])/g, " $1"),
              150,
            );
          if (fields[key].length > 150)
            throw Error("Profile fields must be 150 characters or fewer.");
        }
        if (
          fields.qualifications.length > 10 ||
          fields.qualifications.some(
            (q) => q.degree.length > 100 || q.college.length > 200,
          )
        )
          throw Error(
            "Use up to 10 qualifications with concise college names.",
          );
        if (
          !draft &&
          (!fields.qualifications.length ||
            fields.qualifications.some((q) => !q.degree || !q.college))
        )
          throw Error(
            "Add the qualification and college for each education entry.",
          );
        if (
          fields.photo &&
          (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(
            fields.photo,
          ) ||
            fields.photo.length > 400000)
        )
          throw Error(
            "Choose a valid profile photo under the preview size limit.",
          );
        const fee =
          payload.fee === "" || payload.fee == null
            ? null
            : Number(payload.fee);
        if (
          (!draft && fee === null) ||
          (fee !== null && (!Number.isSafeInteger(fee) || fee < 0))
        )
          throw Error("Enter a whole consultation fee in rupees.");
        if (
          fields.registrationNumber &&
          fields.registrationCouncil &&
          data.providers.some(
            (p) =>
              p.id !== id &&
              p.registrationNumber?.toLowerCase() ===
                fields.registrationNumber.toLowerCase() &&
              p.registrationCouncil?.toLowerCase() ===
                fields.registrationCouncil.toLowerCase(),
          )
        )
          throw Error(
            "A doctor with this registration number and council already exists at this hospital.",
          );
        const wasDraft = existing?.profileStatus === "draft";
        const doctor = existing || { id: uid("doctor"), active: !draft };
        Object.assign(doctor, fields, { fee });
        if (!existing) data.providers.push(doctor);
        else if (wasDraft && !draft) doctor.active = true;
        audit(
          data,
          (draft ? "Doctor draft saved · " : "Doctor profile saved · ") +
            doctor.name,
          doctor.id,
          "schedule",
        );
        return doctor;
      });
    },
    async proposeSessionChange(id, payload) {
      manager();
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id);
        if (!s) throw Error("Session not found.");
        if (s.replacementId)
          throw Error(
            "This session was replaced. Edit its replacement session.",
          );
        if (s.changeRequest?.status === "pending")
          throw Error("Review or withdraw the existing change request first.");
        if (s.date < DAY)
          throw Error("Historical sessions cannot be rescheduled.");
        const affected = data.appointments.filter(
          (a) =>
            a.sessionId === id &&
            !["completed", "cancelled", "no-show"].includes(a.visit),
        );
        if (!affected.length)
          throw Error(
            "There are no active appointments to reschedule. Completed visits stay unchanged.",
          );
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(payload.date) ||
          payload.date < DAY ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.start) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.end) ||
          payload.start >= payload.end
        )
          throw Error("Choose a valid date and start/end time.");
        const capacity = Number(payload.capacity);
        if (
          !Number.isInteger(capacity) ||
          capacity < affected.length ||
          capacity > 200
        )
          throw Error(
            "Capacity must cover the affected appointments and be no greater than 200.",
          );
        if (
          data.sessions.some(
            (x) =>
              x.id !== id &&
              x.doctorId === s.doctorId &&
              x.date === payload.date &&
              payload.start < x.end &&
              payload.end > x.start,
          )
        )
          throw Error("The proposed time overlaps another session.");
        if (
          payload.date === s.date &&
          payload.start === s.start &&
          payload.end === s.end
        )
          throw Error(
            "Change the date or time, or save only the capacity in Edit session.",
          );
        s.changeRequest = {
          id: uid("change"),
          status: "pending",
          at: now(),
          reason: text(payload.reason, "Reason", 600),
          previousOpen: s.open,
          proposed: {
            date: payload.date,
            start: payload.start,
            end: payload.end,
            capacity,
            doctorId: s.doctorId,
          },
          patients: affected.map((a) => ({
            appointmentId: a.id,
            state: "pending",
            time: payload.start,
            notes: [],
          })),
        };
        s.open = false;
        s.pauseReason = "Schedule change under review";
        audit(data, "Session change proposed; bookings paused", id, "schedule");
        return s;
      });
    },
    async reviewSessionPatient(id, appointmentId, state, time, note) {
      manager();
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id),
          r = s?.changeRequest,
          p = r?.patients.find((p) => p.appointmentId === appointmentId);
        if (!p || r.status !== "pending")
          throw Error("This change request is no longer pending.");
        if (
          ![
            "contacted",
            "accepted",
            "declined",
            "cancellation-requested",
          ].includes(state)
        )
          throw Error("Choose a valid patient response.");
        const a = appointment(data, appointmentId);
        if (a.sessionId !== id || a.visit === "completed")
          throw Error(
            "This visit has changed. Withdraw and review a new request.",
          );
        if (
          state === "accepted" &&
          (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
            time < r.proposed.start ||
            time >= r.proposed.end)
        )
          throw Error(
            "Choose an appointment time within the proposed session.",
          );
        p.state = state;
        p.time = time;
        p.notes.push({
          at: now(),
          actor: actor(),
          text: text(note, "Contact / agreement note", 600),
          state,
        });
        history(a, "Schedule change response: " + state + " · " + note);
        audit(
          data,
          "Patient response recorded for session change",
          id,
          "schedule",
        );
        return s;
      });
    },
    async finishSessionChange(id, apply) {
      manager();
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id),
          r = s?.changeRequest;
        if (!r || r.status !== "pending")
          throw Error("No pending change request.");
        if (!apply) {
          r.status = "withdrawn";
          r.finishedAt = now();
          s.pauseReason = "Change withdrawn; review before reopening";
          audit(
            data,
            "Session change withdrawn; bookings remain paused",
            id,
            "schedule",
          );
          return s;
        }
        if (r.patients.some((p) => p.state !== "accepted"))
          throw Error(
            "Record patient agreement for every affected appointment before applying this change.",
          );
        const current = data.appointments.filter(
          (a) =>
            a.sessionId === id &&
            !["completed", "cancelled", "no-show"].includes(a.visit),
        );
        if (
          current.length !== r.patients.length ||
          current.some((a) => !r.patients.some((p) => p.appointmentId === a.id))
        )
          throw Error(
            "The booking list changed. Withdraw this request and review again.",
          );
        if (!data.providers.find((d) => d.id === s.doctorId)?.active)
          throw Error("This doctor affiliation is inactive.");
        if (
          data.sessions.some(
            (x) =>
              x.id !== id &&
              x.doctorId === s.doctorId &&
              x.date === r.proposed.date &&
              r.proposed.start < x.end &&
              r.proposed.end > x.start,
          )
        )
          throw Error("Another session now overlaps the proposed time.");
        const replacement = {
          id: uid("session"),
          ...r.proposed,
          open: false,
          replacesId: id,
          pauseReason:
            "Rescheduled visits; review availability before reopening",
        };
        data.sessions.push(replacement);
        for (const p of r.patients) {
          const a = appointment(data, p.appointmentId);
          a.rescheduleHistory ||= [];
          a.rescheduleHistory.push({
            at: now(),
            from: {
              sessionId: a.sessionId,
              date: a.date,
              time: a.time,
              doctorId: a.doctorId,
              visit: a.visit,
            },
            to: {
              sessionId: replacement.id,
              date: replacement.date,
              time: p.time,
              doctorId: replacement.doctorId,
            },
            reason: r.reason,
            agreement: p.notes.at(-1),
          });
          if (a.date !== replacement.date) a.visit = "not-arrived";
          Object.assign(a, {
            sessionId: replacement.id,
            date: replacement.date,
            time: p.time,
          });
          history(
            a,
            "Rescheduled with recorded patient agreement · " +
              replacement.date +
              " " +
              p.time,
          );
        }
        r.status = "applied";
        r.finishedAt = now();
        s.replacementId = replacement.id;
        s.open = false;
        s.pauseReason = "Replaced after patient agreement";
        audit(
          data,
          "Session change applied; original history retained",
          id,
          "schedule",
        );
        return replacement;
      });
    },
    async updateDoctorAvailability(id, payload) {
      requireTask("visit");
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id);
        if (!s || s.date < DAY || s.replacementId)
          throw Error("Choose a current or upcoming session.");
        if (!["delay", "absent", "leave", "available"].includes(payload.kind))
          throw Error("Choose an availability update.");
        const reason = text(payload.reason, "Reason / update note", 600);
        if (
          payload.kind === "delay" &&
          payload.eta &&
          (!/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.eta) ||
            payload.eta < s.start ||
            payload.eta >= s.end)
        )
          throw Error(
            "Expected arrival must be within the session. Use unavailable if the doctor cannot attend.",
          );
        if (
          payload.kind === "leave" &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(payload.from) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(payload.to) ||
            payload.from < DAY ||
            payload.from > payload.to ||
            s.date < payload.from ||
            s.date > payload.to)
        )
          throw Error(
            "Choose a date range including this session, starting on or after the demo date.",
          );
        const affected =
          payload.kind === "leave"
            ? data.sessions.filter(
                (x) =>
                  x.doctorId === s.doctorId &&
                  x.date >= payload.from &&
                  x.date <= payload.to &&
                  !x.replacementId,
              )
            : [s];
        for (const session of affected) {
          session.availabilityHistory ||= [];
          session.availabilityHistory.push({
            at: now(),
            actor: actor(),
            ...payload,
            reason,
          });
          session.availability = {
            kind: payload.kind,
            eta: payload.eta || null,
            reason,
            at: now(),
          };
          if (payload.kind === "absent" || payload.kind === "leave") {
            session.open = false;
            session.pauseReason = "Doctor unavailable";
          }
          if (payload.kind !== "available")
            for (const a of data.appointments.filter(
              (a) =>
                a.sessionId === session.id &&
                !["completed", "cancelled", "no-show"].includes(a.visit),
            )) {
              if (a.availabilityTask?.state === "resolved") {
                a.availabilityTasks ||= [];
                a.availabilityTasks.push(a.availabilityTask);
                a.availabilityTask = null;
              }
              a.availabilityTask ||= {
                state: "needs-contact",
                originSessionId: session.id,
                notes: [],
              };
              a.availabilityTask.notes.push({
                at: now(),
                actor: actor(),
                text: reason,
              });
              history(
                a,
                "Doctor availability: " + payload.kind + " · " + reason,
              );
            }
          audit(
            data,
            "Doctor availability updated: " + payload.kind,
            session.id,
            "schedule",
          );
        }
        return affected;
      });
    },
    async updateAvailabilityPatient(id, payload) {
      requireTask("visit");
      return transact((data) => {
        const a = appointment(data, id);
        if (!a.availabilityTask)
          throw Error("No availability follow-up for this appointment.");
        const note = text(payload.note, "Follow-up note", 600),
          task = a.availabilityTask;
        if (payload.action === "contacted") {
          task.state = "contacted";
        } else if (payload.action === "keep-booking") {
          const current = data.sessions.find((s) => s.id === a.sessionId);
          if (!payload.agreed)
            throw Error(
              "Confirm the patient agreed to keep the original appointment.",
            );
          if (
            !current ||
            current.replacementId ||
            current.changeRequest?.status === "pending" ||
            ["absent", "leave"].includes(current.availability?.kind) ||
            !data.providers.find((d) => d.id === a.doctorId)?.active
          )
            throw Error(
              "Confirm the doctor is available and resolve pending schedule changes first.",
            );
          task.state = "resolved";
          task.resolution =
            "Original appointment retained with patient agreement";
          delete task.offer;
        } else if (payload.action === "cancel-request") {
          task.state = "cancellation-requested";
          data.support.push({
            id: uid("HELP"),
            createdBy: staffId,
            category: "Appointment issue",
            reference: a.reference,
            phone: data.facility.phone,
            description:
              "Cancellation requested after doctor unavailability: " + note,
            at: now(),
            status: "Saved locally · not sent",
          });
        } else if (["offer-time", "offer-doctor"].includes(payload.action)) {
          const target = data.sessions.find((s) => s.id === payload.sessionId);
          if (
            !target ||
            !target.open ||
            target.date < DAY ||
            target.id === a.sessionId ||
            ["absent", "leave"].includes(target.availability?.kind) ||
            !data.providers.find((d) => d.id === target.doctorId)?.active ||
            booked(data, target.id) >= target.capacity
          )
            throw Error("Choose another available session with a free place.");
          if (
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.time) ||
            payload.time < target.start ||
            payload.time >= target.end
          )
            throw Error("Choose a time within the alternative session.");
          if (payload.action === "offer-time" && target.doctorId !== a.doctorId)
            throw Error(
              "Choose the same doctor or select Offer another doctor.",
            );
          if (
            payload.action === "offer-doctor" &&
            target.doctorId === a.doctorId
          )
            throw Error("Choose a different doctor.");
          task.offer = { sessionId: target.id, time: payload.time, at: now() };
          task.state = "offer-pending";
        } else if (payload.action === "accept-offer") {
          if (!payload.agreed || !task.offer || task.state !== "offer-pending")
            throw Error("Record the patient’s agreement to an existing offer.");
          const target = data.sessions.find(
            (s) => s.id === task.offer.sessionId,
          );
          if (
            !target ||
            !target.open ||
            booked(data, target.id) >= target.capacity ||
            ["absent", "leave"].includes(target.availability?.kind) ||
            !data.providers.find((d) => d.id === target.doctorId)?.active ||
            task.offer.time < target.start ||
            task.offer.time >= target.end
          )
            throw Error(
              "The offered session is no longer available. Offer another time.",
            );
          if (
            data.sessions.some(
              (s) =>
                s.changeRequest?.status === "pending" &&
                s.changeRequest.patients.some((p) => p.appointmentId === id),
            )
          )
            throw Error(
              "An administrator must withdraw the pending session change before moving this booking separately.",
            );
          if (a.visit === "completed")
            throw Error("Completed visits cannot be moved.");
          a.rescheduleHistory ||= [];
          a.rescheduleHistory.push({
            at: now(),
            from: {
              sessionId: a.sessionId,
              date: a.date,
              time: a.time,
              doctorId: a.doctorId,
              visit: a.visit,
            },
            to: {
              sessionId: target.id,
              date: target.date,
              time: task.offer.time,
              doctorId: target.doctorId,
            },
            reason: note,
          });
          if (a.date !== target.date) a.visit = "not-arrived";
          Object.assign(a, {
            sessionId: target.id,
            date: target.date,
            time: task.offer.time,
            doctorId: target.doctorId,
          });
          task.state = "resolved";
        } else throw Error("Choose a follow-up action.");
        task.notes.push({
          at: now(),
          actor: actor(),
          text: note,
          action: payload.action,
        });
        history(a, "Availability follow-up: " + payload.action + " · " + note);
        return a;
      });
    },
    async addDoctor(payload) {
      return this.saveDoctorProfile(payload);
    },
    async pauseDoctorBookings(id, reason) {
      requireTask("visit");
      return transact((data) => {
        const s = data.sessions.find((s) => s.id === id);
        if (!s || s.replacementId || s.date < DAY)
          throw Error("Choose a current session.");
        s.open = false;
        s.pauseReason = text(reason, "Reason", 600);
        audit(data, "Reception paused new bookings", id, "schedule");
        return s;
      });
    },
    async addTeam(payload) {
      manager();
      const loginId = validLogin(payload.loginId);
      if (!["frontdesk", "manager"].includes(payload.role))
        throw Error("Choose a staff role.");
      const email = text(payload.email, "Work email", 150);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw Error("Enter a valid work email.");
      if (payload.password !== payload.confirmPassword)
        throw Error("The passwords do not match.");
      ensureUniqueLogin(loginId, email);
      const credential = await makeCredential(payload.password);
      ensureUniqueLogin(loginId, email);
      return transact((data) => {
        const member = {
          id: uid("user"),
          name: text(payload.name, "Name", 100),
          email,
          loginId,
          role: roleLabels[payload.role],
          status: "Active local account",
          credential,
          mustChangePassword: true,
        };
        data.team.push(member);
        audit(
          data,
          "Staff account created · " + member.name,
          member.id,
          "staff",
        );
        return publicMember(member);
      });
    },
    async addSupport(payload) {
      return transact((data) => {
        const description = text(
            payload.description,
            "Issue description",
            2000,
          ),
          phone = text(payload.phone, "Callback number", 30);
        if (phone.replace(/\D/g, "").length < 10)
          throw Error("Enter a callback number with at least 10 digits.");
        const req = {
          createdBy: staffId,
          id: "HELP-" + String(data.support.length + 1001),
          category: text(payload.category, "Category", 80),
          reference: String(payload.reference || "")
            .trim()
            .slice(0, 100),
          phone,
          description,
          at: now(),
          status: "Saved locally · not sent",
        };
        data.support.push(req);
        audit(data, "Support request saved locally", req.id, "support");
        return req;
      });
    },
    async markNotificationsRead(ids) {
      return transact((data) => {
        data.notificationRead ??= {};
        data.notificationRead[staffId] ??=
          (["u1", "u2"].includes(staffId)
            ? data.notificationRead[role]
            : null) || [];
        data.notificationRead[staffId] = [
          ...new Set([...data.notificationRead[staffId], ...ids.map(String)]),
        ];
        return data.notificationRead;
      });
    },
    async updateTeam(id, payload) {
      manager();
      return transact((data) => {
        const m = data.team.find((m) => m.id === id);
        if (!m) throw Error("Staff record not found.");
        if (id === staffId)
          throw Error(
            "The current demo operator cannot change their own access here.",
          );
        if (
          m.role === roleLabels.manager &&
          (!payload.active || payload.role !== "manager") &&
          !data.team.some(
            (t) =>
              t.id !== id &&
              t.role === roleLabels.manager &&
              t.status.startsWith("Active"),
          )
        )
          throw Error("Keep at least one active administrator.");
        m.permissions = payload.permissions || m.permissions;
        m.name = text(payload.name, "Staff name", 100);
        m.email = String(payload.email || "").trim();
        if (
          m.email &&
          accounts().some(
            (t) =>
              t.id !== id && t.email.toLowerCase() === m.email.toLowerCase(),
          )
        )
          throw Error("This email belongs to another staff member.");
        if (payload.active && !m.email && !demoEmails[m.id])
          throw Error("Enter a work email for this account.");
        if (m.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email))
          throw Error("Enter a valid email.");
        ensureUniqueLogin(m.loginId, m.email, id);
        m.role = roleLabels[payload.role] || roleLabels.frontdesk;
        m.status = payload.active
          ? "Active demo account"
          : "Deactivated demo account";
        audit(data, "Staff access updated · " + m.name, id, "staff");
        return publicMember(m);
      });
    },
    async setDoctorFee(id, value) {
      manager();
      const fee = Number(value);
      if (String(value).trim() === "" || !Number.isSafeInteger(fee) || fee < 0)
        throw Error("Enter a whole amount in rupees.");
      return transact((data) => {
        const doctor = data.providers.find((d) => d.id === id);
        if (!doctor) throw Error("Doctor unavailable.");
        doctor.fee = fee;
        audit(
          data,
          "Consultation fee for future bookings set to ₹" + fee,
          id,
          "schedule",
        );
      });
    },
    async updateAffiliation(id, active, reason) {
      manager();
      reason = text(reason, "Affiliation change reason");
      return transact((data) => {
        const p = data.providers.find((p) => p.id === id);
        if (!p) throw Error("Doctor not found.");
        if (active && p.profileStatus === "draft")
          throw Error(
            "Complete and save the doctor profile before activating it.",
          );
        p.active = !!active;
        if (!active)
          data.sessions
            .filter((s) => s.doctorId === id && s.date >= DAY)
            .forEach((s) => {
              s.open = false;
              s.pauseReason = "Hospital affiliation paused";
            });
        audit(
          data,
          (active ? "Activated" : "Paused") +
            " hospital affiliation · " +
            p.name +
            " · " +
            reason,
          id,
          "schedule",
        );
        return p;
      });
    },
    async addSupportMessage(id, message, simulate = false) {
      return transact((data) => {
        const r = data.support.find((r) => r.id === id);
        if (!r) throw Error("Support request not found.");
        r.messages ??= [];
        const entry = {
          at: now(),
          actor: simulate ? "Simulated support agent" : operator().name,
          text: simulate
            ? "Example response: please confirm the appointment or transfer reference. This is an automatic local demonstration; no support agent received your request."
            : text(message, "Message", 2000),
        };
        r.messages.push(entry);
        audit(
          data,
          simulate
            ? "Example support reply generated"
            : "Local support follow-up saved",
          id,
          "support",
        );
        return r;
      });
    },
    async logRecordAccess(id, action) {
      requireTask("documents");
      return transact((data) => {
        const a = appointment(data, id);
        audit(
          data,
          text(action, "Record action", 150),
          a.reference,
          "record-access",
        );
        return true;
      });
    },
    async reset() {
      manager();
      if (KEY !== DEFAULT_KEY)
        throw Error(
          "Sample reset is available only in the demonstration hospital.",
        );
      const documentIds = db.appointments.flatMap((a) =>
        a.documents.map((d) => d.id),
      );
      const next = seed();
      const raw = JSON.stringify(next);
      localStorage.setItem(KEY, raw);
      db = next;
      lastRaw = raw;
      storageMessage = "";
      try {
        const d = await openFiles();
        await new Promise((resolve, reject) => {
          const tx = d.transaction("files", "readwrite");
          for (const id of documentIds) tx.objectStore("files").delete(id);
          tx.oncomplete = resolve;
          tx.onerror = reject;
        });
      } catch {}
      return clone(db);
    },
  };
})();
