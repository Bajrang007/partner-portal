/* Local adapter. Replace this boundary with the shared authenticated API before production. */
(() => {
  "use strict";
  const KEY = "project-health-hospital-v2";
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
    return db.team
      .filter((m) => m.role !== "Finance")
      .map((m) => ({ ...m, email: m.email || demoEmails[m.id] || "" }));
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
    selectStaff(id) {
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
          !/^\d{2}:\d{2}$/.test(payload.start) ||
          !/^\d{2}:\d{2}$/.test(payload.end) ||
          payload.start >= payload.end
        )
          throw Error("End time must be after start time.");
        const capacity = Number(payload.capacity);
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200)
          throw Error("Capacity must be a whole number between 1 and 200.");
        let s = data.sessions.find((s) => s.id === id);
        if (id && !s) throw Error("Session not found.");
        const count = id ? booked(data, id) : 0;
        if (capacity < count)
          throw Error(
            "Capacity cannot be below " + count + " existing bookings.",
          );
        if (
          count &&
          ["date", "start", "end", "doctorId"].some((k) => payload[k] !== s[k])
        )
          throw Error(
            "This session has bookings. Keep its doctor and times; contact support to coordinate a change.",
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
    async addDoctor(payload) {
      manager();
      return transact((data) => {
        const name = text(payload.name, "Doctor name", 100),
          department = text(payload.department, "Department", 100);
        if (
          data.providers.some(
            (p) => p.name.toLowerCase() === name.toLowerCase(),
          )
        )
          throw Error("This doctor already exists.");
        const p = { id: uid("doctor"), name, department, active: true };
        data.providers.push(p);
        audit(data, "Doctor profile added · " + name, p.id, "schedule");
        return p;
      });
    },
    async addTeam(payload) {
      manager();
      return transact((data) => {
        if (
          accounts().some(
            (m) =>
              m.email.toLowerCase() ===
              String(payload.email).trim().toLowerCase(),
          )
        )
          throw Error("A staff account already uses that email.");
        const member = {
          id: uid("user"),
          name: text(payload.name, "Name", 100),
          email: text(payload.email, "Email", 150),
          role: roleLabels[payload.role] || roleLabels.frontdesk,
          status: "Draft · invitation not sent",
        };
        data.team.push(member);
        audit(
          data,
          "Staff invitation draft saved · " + member.name,
          member.id,
          "staff",
        );
        return member;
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
        m.role = roleLabels[payload.role] || roleLabels.frontdesk;
        m.status = payload.active
          ? "Active demo account"
          : "Deactivated demo account";
        audit(data, "Staff access updated · " + m.name, id, "staff");
        return m;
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
          tx.objectStore("files").clear();
          tx.oncomplete = resolve;
          tx.onerror = reject;
        });
      } catch {}
      return clone(db);
    },
  };
})();
