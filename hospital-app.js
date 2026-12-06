(() => {
  "use strict";
  const api = window.partnerService,
    $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const S = {
    view: "appointments",
    role: "frontdesk",
    data: null,
    tab: "today",
    date: api.DAY,
    search: "",
    doctor: "all",
    status: "all",
    department: "all",
    payFilter: "all",
    sort: "time",
    page: 1,
    detailTab: "visit",
    selected: null,
    scheduleDoctor: "all",
    scheduleDate: "",
    settingsTab: "profile",
    reportDate: api.DAY,
    paymentPeriod: "all",
    paymentTab: "collections",
    settlementId: null,
    settlementSection: "summary",
    grant: null,
  };
  const paths = {
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 11h18m-13 4h2m4 0h2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    building:
      '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1m-6 4h1m4 0h1m-5 10v-5h4v5"/>',
    chart: '<path d="M4 3v17h17M8 15v-4m5 4V7m5 8v-7"/>',
    wallet:
      '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V5l13-3v3m5 7h-5v4h5"/>',
    heart:
      '<path d="M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-4 4 2 10 8 15 6-5 12-11 8-15Z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 0 1 6 1c0 2-3 2-3 4m0 3v1"/>',
    settings:
      '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-2-5h4l1 3 3 1 3 2-2 3 2 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 2-3-2-3 3-2 3-1 1-3Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    users:
      '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    shield:
      '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    print: '<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7zM17 11h1"/>',
  };
  const icon = (n) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n] || paths.info}</svg>`;
  const esc = (v = "") =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const money = (n) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  const dateLabel = (d, full = false) =>
    new Date(d + "T12:00:00+05:30").toLocaleDateString("en-IN", {
      day: "numeric",
      month: full ? "long" : "short",
      year: full ? "numeric" : undefined,
    });
  const timeLabel = (t) => {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
  };
  const timestamp = (t) =>
    new Date(t).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) + " IST";
  const dayOf = (t) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(t));
  const initials = (n) =>
    n
      .split(" ")
      .map((x) => x[0])
      .slice(0, 2)
      .join("");
  const doctor = (id) =>
    S.data.providers.find((d) => d.id === id) || {
      name: "Doctor unavailable",
      department: "—",
    };
  const appt = (id) => S.data.appointments.find((a) => a.id === id);
  const visitNames = {
    "not-arrived": "Expected",
    arrived: "Checked in",
    completed: "Visit complete",
  };
  const payNames = {
    online: "Paid · Online",
    cash: "Paid · Cash",
    pending: "Payment pending",
    failed: "Transaction failed",
  };
  const badge = (key, label) =>
    `<span class="badge ${esc(key)}">${esc(label)}</span>`;
  const manager = () => S.role === "manager";
  const notice = (message, type = "info") =>
    `<div class="alert ${type}">${icon("info")}<div>${message}</div></div>`;
  const empty = (title, copy, extra = "") =>
    `<div class="empty-state">${icon("calendar")}<strong>${title}</strong><p>${copy}</p>${extra}</div>`;
  const pageHistory = [];
  const historyKeys = Object.keys(S).filter(
    (key) => !["data", "role", "grant", "selected", "detailTab"].includes(key),
  );
  function heading(kicker, title, subtitle, side = "") {
    return `<div class="page-heading"><div class="heading-with-back"><button type="button" class="icon-button back-button" data-page-back aria-label="Back to previous page" title="${pageHistory.length ? "Back to previous page" : "You are on your starting page"}" ${pageHistory.length ? "" : "disabled"}>${icon("back")}</button><div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div></div><div class="heading-side">${side}</div></div>`;
  }
  const datePill = () =>
    `<span class="date-pill">${icon("calendar")}Tue, 3 Nov 2026 <small>DEMO DAY</small></span>`;
  function metric(label, value, note, ic = "users", tone = "", action = "") {
    return `<${action ? "button" : "div"} class="metric ${tone}" ${action ? `data-metric="${action}"` : ""}><span class="metric-label">${label}</span><span class="metric-icon">${icon(ic)}</span><strong>${value}</strong><small>${note}</small></${action ? "button" : "div"}>`;
  }
  function providerOptions(selected = "all", all = true) {
    return `${all ? '<option value="all">All doctors</option>' : ""}${S.data.providers.map((d) => `<option value="${esc(d.id)}" ${selected === d.id ? "selected" : ""} ${!all && !d.active ? "disabled" : ""}>${esc(d.name)}</option>`).join("")}`;
  }
  let attachment = null;
  let toastTimer,
    actionSubmit = null,
    previewURL = null,
    grantTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => ($("#toast").hidden = true), 4500);
  }
  function mobileClose() {
    document.querySelector(".main-shell").inert = false;
    $("#sidebar").classList.remove("open");
    $("#mobileBackdrop").hidden = true;
    $("#mobileMenu").setAttribute("aria-expanded", "false");
  }
  async function refresh() {
    S.data = await api.getData();
    render();
    if ($("#appointmentDialog").open && S.selected) renderAppointment();
  }
  const canFinance = () => manager();
  function canNavigate(view) {
    if (view === "documents") return api.allowed("documents");
    return (
      !["overview", "payments", "activity", "settings"].includes(view) ||
      manager()
    );
  }
  function navigate(view, changes = {}) {
    if (!canNavigate(view)) return;
    if (
      view !== S.view ||
      Object.entries(changes).some(([key, value]) => S[key] !== value)
    ) {
      pageHistory.push({
        state: Object.fromEntries(historyKeys.map((key) => [key, S[key]])),
        scroll: window.scrollY,
        reception: reception.navigationState(),
        extras: extras.navigationState(),
      });
      if (pageHistory.length > 40) pageHistory.shift();
    }
    Object.assign(S, changes, { view });
    mobileClose();
    render();
    $("#main").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function goBack() {
    const previous = pageHistory.pop();
    if (!previous) return;
    Object.assign(S, previous.state);
    reception.restoreNavigation(previous.reception);
    extras.restoreNavigation(previous.extras);
    mobileClose();
    render();
    $("#main").focus({ preventScroll: true });
    window.scrollTo({ top: previous.scroll, behavior: "instant" });
  }
  function render() {
    $$(".manager-only").forEach((x) => (x.hidden = !manager()));
    const member = api.operator();
    $("#userRole").textContent = member.role;
    $("#staffName").textContent = member.name;
    $(".avatar").textContent = initials(member.name);
    $(".branch-label").textContent = S.data.facility.branch;
    $$("button[data-nav]").forEach(
      (button) => (button.hidden = !canNavigate(button.dataset.nav)),
    );
    $("#settingsNavLabel").textContent = manager()
      ? "Settings & policies"
      : "Policies & access";
    $("#hospitalName").textContent = S.data.facility.name;
    $("#sidebarHospital").textContent = S.data.facility.name;
    $("#navCount").textContent = S.data.appointments.filter(
      (a) => a.date === api.DAY,
    ).length;
    $$("[data-nav]").forEach((x) => {
      x.classList.toggle("active", x.dataset.nav === S.view);
      if (x.dataset.nav === S.view) x.setAttribute("aria-current", "page");
      else x.removeAttribute("aria-current");
    });
    const views = {
      appointments: reception.appointments,
      documents: reception.documents,
      schedules: renderSchedules,
      overview: extras.renderOverview,
      payments: extras.renderPayments,
      notifications: extras.renderNotifications,
      activity: extras.renderActivity,
      help: renderHelp,
      settings: renderSettings,
    };
    $("#main").innerHTML =
      (S.data.storageMessage
        ? notice(esc(S.data.storageMessage), "error")
        : "") + views[S.view]();
    extras.augment();
    document.title =
      (S.view === "appointments"
        ? "Appointments"
        : S.view === "schedules"
          ? "Doctor schedules"
          : S.view[0].toUpperCase() + S.view.slice(1)) + " · Project Health";
  }
  function filteredAppointments() {
    const query = S.search.trim().toLowerCase();
    const rows = S.data.appointments.filter(
      (a) =>
        (S.tab === "all"
          ? true
          : S.tab === "upcoming"
            ? a.date > api.DAY
            : S.tab === "documents"
              ? a.visit === "completed" &&
                !a.documents.some((d) => !d.withdrawn)
              : a.date === S.date) &&
        (S.doctor === "all" || a.doctorId === S.doctor) &&
        (S.department === "all" ||
          doctor(a.doctorId).department === S.department) &&
        (S.status === "all" || a.visit === S.status) &&
        (S.payFilter === "all" || api.payment(a) === S.payFilter) &&
        (!query ||
          [
            a.patient,
            a.reference,
            a.patientId,
            a.phone,
            doctor(a.doctorId).name,
          ]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    );
    return rows.sort((a, b) =>
      S.sort === "patient"
        ? a.patient.localeCompare(b.patient)
        : S.sort === "time-desc"
          ? (b.date + b.time).localeCompare(a.date + a.time)
          : (a.date + a.time).localeCompare(b.date + b.time),
    );
  }
  function appointmentRows(rows) {
    return rows
      .map((a, i) => {
        const d = doctor(a.doctorId),
          pay = api.payment(a);
        return `<tr><td><strong>${timeLabel(a.time)}</strong><small>${dateLabel(a.date)}</small></td><td><button class="patient-button" data-open="${a.id}" aria-label="Open ${esc(a.patient)} appointment"><span class="patient-initial tone-${a.patientId.slice(-2) % 4}">${esc(initials(a.patient))}</span><span><strong>${esc(a.patient)}</strong><small>${a.reference}</small><small class="mobile-doctor">${esc(d.name)}</small></span></button></td><td class="doctor-column"><strong>${esc(d.name)}</strong><small>${esc(d.department)}</small></td><td><div class="status-stack">${badge(a.visit, a.visit === "completed" ? "Completed" : visitNames[a.visit])}<span class="payment-label ${pay}">${icon(pay === "cash" || pay === "online" ? "check" : "wallet")}${payNames[pay]}</span></div></td><td class="next-step-cell"><button class="row-action" data-open="${a.id}" ${a.visit === "not-arrived" && a.date <= api.DAY ? 'data-check-in="true"' : ""}>${a.visit === "not-arrived" && a.date <= api.DAY ? "Check in" : a.visit === "arrived" ? "Open visit" : a.visit === "completed" ? "View visit" : "View"}</button></td>${api.allowed("documents") ? `<td class="documents-cell"><button class="row-action document-shortcut" data-open="${a.id}" data-open-tab="documents" aria-label="Documents for ${esc(a.patient)}">${icon("file")}${a.documents.some((d) => !d.withdrawn) ? "View · " + a.documents.filter((d) => !d.withdrawn).length : "Add"}</button></td>` : ""}</tr>`;
      })
      .join("");
  }
  function appointmentResults() {
    const all = filteredAppointments();
    const pages = Math.max(1, Math.ceil(all.length / 6));
    S.page = Math.min(S.page, pages);
    const rows = all.slice((S.page - 1) * 6, S.page * 6);
    return `<div class="card-heading list-count"><div><h2>${S.tab === "all" ? "All appointments" : S.tab === "upcoming" ? "Upcoming appointments" : S.tab === "documents" ? "Visits without documents" : S.date === api.DAY ? "Today’s appointments" : dateLabel(S.date, true)}</h2><p>${S.tab === "documents" ? "Completed visits with no active documents. Some visits may not need an upload." : "Confirmed bookings from the patient app"}</p></div><small>${all.length} appointments</small></div>${rows.length ? `<table class="appointment-table"><thead><tr><th>TIME</th><th>PATIENT</th><th class="doctor-column">DOCTOR & DEPARTMENT</th><th>VISIT & PAYMENT</th><th>NEXT STEP</th>${api.allowed("documents") ? "<th>DOCUMENTS</th>" : ""}</tr></thead><tbody>${appointmentRows(rows)}</tbody></table>` : empty("No appointments in this view", "Try a different date or clear the search and filters.", '<button class="button" data-action="clear-filters">Clear filters</button>')}<div class="table-footer"><span>${all.length ? `${(S.page - 1) * 6 + 1}–${Math.min(S.page * 6, all.length)} of ${all.length}` : "0"} appointments · IST</span><div class="pager"><button aria-label="Previous page" data-page="-1" ${S.page === 1 ? "disabled" : ""}>‹</button><span>Page ${S.page} of ${pages}</span><button aria-label="Next page" data-page="1" ${S.page === pages ? "disabled" : ""}>›</button></div></div>`;
  }
  const reception = window.createReceptionViews({
    S,
    api,
    esc,
    heading,
    datePill,
    icon,
    providerOptions,
    appointmentResults,
    doctor,
    dateLabel,
    empty,
  });
  function renderSchedules() {
    const sessions = S.data.sessions
      .filter(
        (s) =>
          (S.scheduleDoctor === "all" || s.doctorId === S.scheduleDoctor) &&
          (!S.scheduleDate || s.date === S.scheduleDate),
      )
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return (
      heading(
        "BOOKABLE AVAILABILITY",
        "Doctor schedules",
        "Manage the appointment places your hospital offers on Project Health.",
        api.allowed("schedule")
          ? '<button class="button primary" data-action="add-session">' +
              icon("plus") +
              " Add session</button>"
          : datePill(),
      ) +
      notice(
        "Capacity here is reserved for <strong>platform bookings</strong>. Completed visits still use their booked place. Pausing a session keeps existing appointments.",
      ) +
      `<div class="filters" style="margin-bottom:20px"><label><span class="sr-only">Filter schedules by doctor</span><select id="scheduleDoctor">${providerOptions(S.scheduleDoctor)}</select></label><small class="muted">${sessions.length} sessions · Demo uses confirmed appointment times</small></div><div class="session-grid">${
        sessions
          .map((s) => {
            const d = doctor(s.doctorId),
              booked = api.booked(S.data, s.id),
              done = S.data.appointments.filter(
                (a) => a.sessionId === s.id && a.visit === "completed",
              ).length;
            return `<section class="card session-card" data-session="${s.id}"><div class="session-top"><div class="doctor-line"><span class="doctor-icon">${icon("users")}</span><div><strong>${esc(d.name)}</strong><small>${esc(d.department)}</small></div></div>${badge(s.open ? "online" : "paused", s.open ? (booked >= s.capacity ? "Fully booked" : "Bookings open") : "Bookings paused")}</div><div class="session-date">${icon("calendar")}${dateLabel(s.date, true)} · ${timeLabel(s.start)}–${timeLabel(s.end)}</div><div class="session-stats"><div><strong>${s.capacity}</strong><small>Platform capacity</small></div><div><strong>${booked}</strong><small>Booked</small></div><div><strong>${done}</strong><small>Completed</small></div></div><div class="progress" aria-label="${booked} of ${s.capacity} places booked"><span style="width:${Math.min(100, (booked / s.capacity) * 100)}%"></span></div><div class="session-bottom"><small>${s.open ? `${Math.max(0, s.capacity - booked)} places available` : "New bookings paused"}</small><div class="button-row">${api.allowed("schedule") ? `<button class="button small" data-edit-session="${s.id}">Edit session</button>` : ""}${api.allowed("schedule") ? `<button class="button small ${s.open ? "" : "primary"}" data-toggle-session="${s.id}">${s.open ? "Pause bookings" : "Reopen bookings"}</button>` : ""}</div></div></section>`;
          })
          .join("") ||
        empty(
          "No sessions",
          "Choose another doctor or ask an administrator to add a session.",
        )
      }</div>`
    );
  }

  function ledger(period = "all") {
    return S.data.appointments.flatMap((a) =>
      a.payments
        .filter((p) => period === "all" || dayOf(p.at) === period)
        .map((p) => ({ ...p, appointment: a })),
    );
  }
  function renderHelp() {
    return (
      heading(
        "WE’RE HERE TO HELP",
        "Help & support",
        "Keep an appointment or settlement reference handy so the team can trace the issue.",
      ) +
      notice(
        "This is a local preview. Requests are saved in this browser and are <strong>not sent</strong>. Support phone, email and response hours will be configured before launch.",
      ) +
      `<div class="two-columns"><section class="card pad"><h2>Tell us what happened</h2><p class="section-intro">Your hospital ID is attached automatically.</p><form id="supportForm" class="form-grid"><label class="field">Issue type<select name="category"><option>Appointment issue</option><option>Doctor schedule</option><option>Missing document</option><option>Payment or settlement</option><option>Account access</option></select></label><label class="field">Callback number<input name="phone" type="tel" required minlength="10" maxlength="30" placeholder="Hospital contact number"></label><label class="field span-2">Appointment or settlement reference <small>Optional</small><input name="reference" maxlength="100" placeholder="e.g. APT-1042"></label><label class="field span-2">Describe the issue<textarea name="description" required maxlength="2000" placeholder="What happened, and what help do you need?"></textarea></label><div id="supportError" class="error-text span-2" role="alert" hidden></div><div class="span-2"><button class="button primary" type="submit">Save demo request</button></div></form></section><div class="stack"><section class="support-choice"><h3>${icon("help")}Contact the partner team</h3><p>Direct call and email actions become available when the team supplies its real contact details.</p><div class="button-row"><button class="button" disabled>Phone not configured</button><button class="button" disabled>Email not configured</button></div></section><section class="card pad"><h2>Requests saved on this device</h2>${
        S.data.support.length
          ? S.data.support
              .slice()
              .reverse()
              .map(
                (r) =>
                  `<div class="policy"><strong>${r.id} · ${esc(r.category)}</strong><p>${esc(r.description)}</p><small class="muted">${esc(r.reference || "General request")} · ${timestamp(r.at)}</small><p>${badge("paused", "Saved locally · not sent")}</p></div>`,
              )
              .join("")
          : empty("No saved requests", "Your local requests will appear here.")
      }</section></div></div>`
    );
  }
  function policyMarkup() {
    return `<h2>Privacy, conduct & account access</h2><p class="section-intro">Draft product guidance for this prototype. Final operational policies must be supplied and approved before launch.</p><div class="policy"><h3>Patient records</h3><p>Use records only for authorised work. A booking, phone number or QR code does not automatically grant access to a patient’s complete history. Access and downloads must be traceable.</p></div><div class="policy"><h3>Respectful patient support</h3><p>Treat patients respectfully. Keep medical information private and raise concerns through the appropriate hospital or platform support channel.</p></div><div class="policy"><h3>Individual staff accounts</h3><p>Do not share credentials. In production, each staff member’s permissions and hospital scope must be enforced by the shared backend. Each account opens its assigned workspace.</p></div><div class="policy"><h3>Demo data on this device</h3><p>Use fictional information only. Appointment changes are saved in local storage; uploaded files are stored in this browser. Nothing is delivered to patients. Resetting the demo removes this version’s local records and files.</p></div><p class="policy-version">Draft version 0.1 · 3 November 2026 · Not a final hospital policy</p>${api.workspaceKey() === "project-health-hospital-v2" ? '<button class="button danger" data-action="reset">Reset demo data</button>' : ""}`;
  }
  function renderSettings() {
    const tabs = manager()
      ? [
          ["profile", "Hospital profile"],
          ["instructions", "Patient instructions"],
          ["doctors", "Doctors"],
          ["team", "Team access"],
          ["rules", "Operating rules"],
          ["policies", "Policies & access"],
        ]
      : [["policies", "Policies & access"]];
    if (!manager()) S.settingsTab = "policies";
    const tab = S.settingsTab,
      f = S.data.facility;
    let body = "";
    if (tab === "policies") body = policyMarkup();
    if (tab === "profile")
      body = `<h2>Hospital profile</h2><p class="section-intro">Information intended for the patient app. Changes stay in this local demo.</p><form id="profileForm" class="form-grid"><label class="field span-2">Hospital name<input name="name" value="${esc(f.name)}" maxlength="100" required></label><label class="field span-2">Address<textarea name="address" maxlength="200" required>${esc(f.address)}</textarea></label><label class="field">Public contact number<input name="phone" type="tel" value="${esc(f.phone)}" required maxlength="30"></label><label class="field">Contact email<input name="email" type="email" value="${esc(f.email)}" required maxlength="150"></label><div class="span-2"><small class="muted">Hospital ID: ${esc(f.id)} · Branch: ${esc(f.branch)}. Identity changes require the onboarding team.</small></div><div class="error-text span-2" id="settingsError" role="alert" hidden></div><div class="span-2"><button class="button primary">Save hospital details</button></div></form>`;
    if (tab === "instructions")
      body = `<h2>Patient arrival instructions</h2><p class="section-intro">Patients read these in the app after booking. Your hospital maintains them here once. This field is optional.</p><form id="instructionsForm"><label class="field">Where should patients go on arrival?<textarea id="instructionsInput" name="instructions" maxlength="600" placeholder="e.g. Visit the ground-floor reception with your appointment ID.">${esc(f.instructions)}</textarea><small>Directions, reception location or documents to bring. Maximum 600 characters.</small></label><div class="subheading"><h3>Patient app preview</h3><small class="muted">Illustration only</small></div><div class="patient-preview"><strong>Before your visit</strong><p id="instructionsPreview">${esc(f.instructions || "No arrival instructions. This section would be hidden in the patient app.")}</p></div><div id="settingsError" class="error-text" role="alert" hidden></div><button class="button primary" style="margin-top:20px">Save instructions</button></form>`;
    if (tab === "doctors")
      body = `<div class="subheading" style="margin-top:0"><h2>Doctors at this hospital</h2><button class="button primary" data-action="add-doctor">${icon("plus")}Add doctor</button></div><p class="section-intro">Doctor profiles identify who provides the consultation. Adding a doctor does not create a portal login.</p>${S.data.providers.map((d) => `<div class="settings-row"><div class="doctor-line"><span class="doctor-icon">${icon("users")}</span><div><strong>${esc(d.name)}</strong><small>${esc(d.department)}</small></div></div>${badge("online", "Bookable profile")}</div>`).join("")}`;
    if (tab === "team")
      body = `<div class="subheading" style="margin-top:0"><h2>Team access</h2><button class="button primary" data-action="add-team">${icon("plus")}Create staff account</button></div><p class="section-intro">Create a login ID and initial password for each staff member. They choose their own password at first sign-in. Accounts work on this device in the local preview.</p>${S.data.team.map((m) => `<div class="settings-row"><div><strong>${esc(m.name)}</strong><small>${esc(m.role)} · ${esc(f.branch)}</small><small>Login ID: ${esc(m.loginId || m.email || "Not created")}</small></div><small class="muted">${esc(m.status)}</small></div>`).join("")}<div class="policy"><h3>Role preview</h3><p>Front desk: appointments, visit updates, cash receipts, visit uploads, pausing bookings and support.<br>Administrator: all front-desk functions, schedule editing, reports, settlements, cash/visit corrections and hospital settings.</p></div>`;
    if (tab === "rules")
      body = `<h2>Operating rules for this demo</h2><p class="section-intro">These are provisional choices for reviewing the interface, not final business rules.</p>${[
        [
          "Bookings",
          "Patient-app bookings arrive confirmed. No second acceptance step.",
        ],
        [
          "Capacity",
          "Sessions reserve places for platform patients. A completed visit still uses a place.",
        ],
        [
          "Session changes",
          "Sessions with bookings keep their doctor, date and times. Staff can pause new bookings; existing bookings stay. Contact support for coordinated changes.",
        ],
        [
          "Payments",
          "₹20 platform fee per paid cash or online appointment. Cash fees are paid by the hospital; online fees are deducted before daily transfers at 11:00–11:30 PM IST. Patient receipts remain separate from settlement payments.",
        ],
        [
          "Medical records",
          "Reception uploads original documents. Missing documents are shown honestly. Doctor summaries and medicine bills need a defined source.",
        ],
        [
          "Still to agree",
          "Appointment time versus arrival window; cancellation, no-show and rescheduling rules; refunds; final staff permissions; patient authorisation and QR sharing.",
        ],
      ]
        .map(([h, p]) => `<div class="policy"><h3>${h}</h3><p>${p}</p></div>`)
        .join("")}`;
    return (
      heading(
        "HOSPITAL PREFERENCES",
        manager() ? "Settings & policies" : "Policies & access",
        manager()
          ? "Keep essential hospital information clear and current."
          : "Understand your responsibilities and the limits of this demo.",
      ) +
      `<div class="settings-layout"><nav class="settings-tabs" aria-label="Settings sections">${tabs.map(([k, v]) => `<button data-settings-tab="${k}" class="${tab === k ? "active" : ""}" aria-pressed="${tab === k}">${v}</button>`).join("")}</nav><section class="card settings-content">${body}</section></div>`
    );
  }

  function openAppointment(id, tab) {
    if (!appt(id)) return;
    if (S.selected !== id) {
      S.grant = null;
      S.accessDenied = null;
      clearTimeout(grantTimer);
    }
    S.selected = id;
    S.detailTab = tab || "visit";
    if (
      ["documents", "access"].includes(S.detailTab) &&
      !api.allowed("documents")
    )
      S.detailTab = "visit";
    renderAppointment();
    if (!$("#appointmentDialog").open) $("#appointmentDialog").showModal();
  }
  function renderAppointment() {
    const a = appt(S.selected);
    if (!a) return;
    const d = doctor(a.doctorId),
      pay = api.payment(a);
    const tabs = [
      ["visit", "Visit details"],
      ["payments", "Payment"],
      ["documents", "Documents"],
      ["history", "Activity"],
      ["access", "Previous records"],
    ].filter(
      ([key]) =>
        !["documents", "access"].includes(key) || api.allowed("documents"),
    );
    let body = "";
    if (S.detailTab === "visit") {
      const step = ["not-arrived", "arrived", "completed"].indexOf(a.visit);
      body = `<div class="visit-steps">${["not-arrived", "arrived", "completed"].map((k, i) => `<div class="visit-step ${i < step ? "done" : i === step ? "current" : ""}"><span>${i < step ? "✓" : i + 1}</span>${visitNames[k]}</div>`).join("")}</div><dl class="detail-grid">${[
        ["Appointment ID", a.reference],
        ["Patient ID", a.patientId],
        ["Age / gender", a.age + " years · " + a.gender],
        ["Recorded location", a.location],
        ["Contact number", a.phone],
        ["Booking source", "Patient application"],
        ["Doctor", d.name],
        ["Department", d.department],
        ["Visit date & time", dateLabel(a.date) + " · " + timeLabel(a.time)],
      ]
        .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
        .join(
          "",
        )}</dl><div class="action-summary"><div><strong>${a.visit === "not-arrived" ? "Verify the patient at reception" : a.visit === "arrived" ? "Has the consultation finished?" : "Consultation marked complete"}</strong><p>${a.visit === "not-arrived" ? "Check the patient, doctor, date and payment before recording arrival." : a.visit === "arrived" ? "Update this only after the hospital confirms the patient has seen the doctor." : "Payment and documents remain separate. Add reports later when available."}</p></div>${a.visit !== "completed" ? `<button class="button ${a.visit === "arrived" ? "teal" : "primary"}" data-action="visit-next" ${a.date > api.DAY ? "disabled" : ""}>${a.visit === "not-arrived" ? "Check in" : "Mark visit complete"}</button>` : api.allowed("documents") ? '<button class="button primary" data-detail-tab="documents">Visit documents</button>' : ""}</div>${a.date > api.DAY ? '<p class="definition">Check-in becomes available on the appointment date. This demo is set to 3 November 2026.</p>' : ""}${manager() ? '<div class="button-row" style="margin-top:16px"><button class="text-button" data-action="correct-visit">Correct a visit update</button></div>' : ""}<div class="subheading"><h3>Need to change this appointment?</h3><button class="text-button" data-support-ref="${a.reference}">Ask support</button></div><p class="definition">Cancellation, no-show and rescheduling rules still need agreement. The demo keeps the confirmed appointment intact while staff prepare a support request.</p>`;
    }
    if (S.detailTab === "payments") {
      body = `<div class="action-summary"><div><span class="eyebrow">CONSULTATION FEE</span><strong class="amount-big">${money(a.fee)}</strong>${badge(pay, payNames[pay])}</div>${!["cash", "online"].includes(pay) && api.allowed("cash") ? '<button class="button primary" data-action="record-cash">Record cash received</button>' : ["cash", "online"].includes(pay) ? '<span class="muted">Payment already recorded</span>' : ""}</div><p class="definition">${pay === "online" ? "Online payment is confirmed by the payment system. Reception cannot manually mark it paid online." : pay === "cash" ? "Cash stays with the hospital. A ₹20 platform fee is payable to Project Health for this paid appointment." : pay === "failed" ? "The online attempt failed. Verify whether another payment succeeded before accepting cash." : "Pending includes patients who selected payment at the hospital."}</p><div class="subheading"><h3>Payment history</h3>${manager() && pay === "cash" ? '<button class="text-button" data-action="void-cash">Correct cash entry</button>' : ""}</div>${
        a.payments.length
          ? a.payments
              .slice()
              .reverse()
              .map(
                (p) =>
                  `<div class="receipt-row ${p.voided ? "voided" : ""}"><div><strong>${p.voided ? "Voided cash entry" : p.kind === "failed" ? "Failed online attempt" : payNames[p.kind]}</strong><small>${timestamp(p.at)} · ${esc(p.actor)}</small><small>${esc(p.reference)}</small>${p.voided ? `<small>Reason: ${esc(p.voidReason)}</small>` : ""}</div><div><strong>${money(p.amount)}</strong><small>${p.kind === "failed" || p.voided ? "Not collected" : "Recorded receipt"}</small></div></div>`,
              )
              .join("")
          : empty(
              "No payment recorded",
              "Record cash only when the hospital has actually received it.",
            )
      }<p class="definition">Partial settlement of hospital platform fees is available in Payments & settlements. Partial patient consultation payments, refunds and direct hospital UPI/card payments are not simulated. A cash correction fixes a mistaken entry; it does not return money.</p>`;
    }
    if (S.detailTab === "documents") {
      body =
        notice(
          "Files stay in this browser. <strong>They are not sent to the patient app.</strong> Use fictional documents only.",
        ) +
        `<div class="subheading" style="margin-top:0"><div><h3>Documents for this visit</h3><small class="muted">${a.reference} · ${dateLabel(a.date, true)}</small></div><div class="button-row"><button class="button" data-action="expect-document">Mark document expected</button><button class="button primary" data-action="upload">${icon("upload")}Add document</button></div></div>${api.categories
          .map((category) => {
            const docs = a.documents.filter(
              (x) => x.category === category && !x.withdrawn,
            );
            return `<section class="policy"><div class="subheading" style="margin:0"><h3>${category}</h3><small class="muted">${docs.length} ${docs.length === 1 ? "file" : "files"}</small></div>${docs.length ? docs.map((doc) => `<div class="document-row">${icon("file")}<div class="document-meta"><strong>${esc(doc.name)}</strong><small>${Math.max(1, Math.ceil(doc.size / 1024))} KB · ${timestamp(doc.at)} · ${esc(doc.actor)}</small><small>Saved locally · Patient ${a.patientId}</small></div><div class="document-actions"><button class="button small" data-preview-doc="${doc.id}">View</button><button class="button small" data-download-doc="${doc.id}">Download</button><button class="text-button" data-withdraw-doc="${doc.id}" aria-label="Withdraw ${esc(doc.name)}">Withdraw</button></div></div>`).join("") : '<p class="definition">' + ((a.expectedDocuments || []).includes(category) ? "Expected · awaiting upload" : "No upload requested") + "</p>"}</section>`;
          })
          .join(
            "",
          )}<p class="definition">Documents remain attached to this patient and appointment automatically. Later lab reports can be added after consultation completion. Withdrawn files remain in the activity history.</p>`;
    }
    if (S.detailTab === "history")
      body = `<h3 style="margin-bottom:23px">Visit activity</h3>${a.history
        .slice()
        .reverse()
        .map(
          (h) =>
            `<div class="history-item"><strong>${esc(h.label)}</strong><small>${timestamp(h.at)} · ${esc(h.actor)}</small></div>`,
        )
        .join("")}`;
    if (S.detailTab === "access") body = accessMarkup(a);
    $("#appointmentDialog").innerHTML =
      `<div class="dialog-header"><div class="heading-with-back"><button class="icon-button back-button" data-close="appointment" aria-label="Back to appointment list" title="Back to appointment list">${icon("back")}</button><div><span class="eyebrow">APPOINTMENT WORKSPACE</span><h2 id="appointmentTitle">${a.reference}</h2><p>${dateLabel(a.date, true)} · ${timeLabel(a.time)} IST</p></div></div></div><div class="appointment-identity"><div class="identity-main"><span class="patient-initial">${esc(initials(a.patient))}</span><div><h3>${esc(a.patient)}</h3><small>${esc(d.name)} · ${esc(d.department)}</small></div></div><div class="status-stack">${badge(a.visit, visitNames[a.visit])}${badge(pay, payNames[pay])}</div></div><div class="appointment-tabs" aria-label="Appointment sections">${tabs.map(([k, v]) => `<button data-detail-tab="${k}" class="${S.detailTab === k ? "active" : ""}" aria-pressed="${S.detailTab === k}">${v}</button>`).join("")}</div><div class="dialog-content">${body}</div><div class="dialog-actions"><button class="button" data-support-ref="${a.reference}">Get help with this visit</button><button class="button" data-close="appointment">Close</button></div>`;
  }
  function accessMarkup(a) {
    const valid =
      S.grant &&
      S.grant.patientId === a.patientId &&
      S.grant.expires > Date.now();
    if (valid)
      return (
        notice(
          "SIMULATED PERMISSION · This fictional preview expires in five minutes. Real patient authorisation and QR scanning require the shared backend.",
        ) +
        `<div class="button-row"><button class="button" data-action="revoke-access">End demo access</button><button class="button primary" data-action="print-record">${icon("print")}Print sample / save PDF</button></div><section class="print-record"><span class="eyebrow">FICTIONAL RECORD · DEMONSTRATION ONLY</span><h2 style="margin:12px 0">Selected previous visit</h2><p><strong>${esc(a.patient)}</strong> · ${a.patientId}</p><p>Selected scope: sample visit dated 12 October 2026.</p><hr><h3>12 October 2026 · Example Care Hospital</h3><p>Department: Orthopaedics · Appointment: DEMO-PREV-001</p><p>This is a layout illustration. No original prescription, report, bill or doctor summary is attached. It is not a complete medical history and contains no clinical findings.</p><p class="definition">Access granted in a local simulation only. The patient’s real record selection, authorisation and access audit must be supplied by the shared platform.</p></section>`
      );
    return (
      (S.accessDenied === a.id
        ? notice(
            "Permission declined in the local simulation. Previous records remain locked.",
          )
        : "") +
      notice(
        "<strong>Previous records need separate permission.</strong> This hospital’s booking does not unlock records from other hospitals.",
      ) +
      `<section class="card pad"><h3>Patient-controlled sharing</h3><ol class="inline-list"><li>The patient presents a sharing QR or reference.</li><li>The patient authorises specific records for a limited time.</li><li>Reception can view or print only that permitted selection.</li></ol>${a.id === "a1042" ? '<button class="button primary" data-action="simulate-access">Preview permission flow</button>' : '<p class="definition">The fictional sharing example is available on Ravi Kumar’s APT-1042. No previous records have been provided for this patient.</p>'}</section><p class="definition">Scanning a real QR, requesting consent and retrieving cross-hospital records are not connected in this frontend.</p>`
    );
  }
  function clearPreview() {
    attachment?.cleanup();
    attachment = null;
    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = null;
    }
  }
  function actionModal(title, body, label, submit) {
    clearPreview();
    actionSubmit = submit;
    $("#actionDialog").innerHTML =
      `<form id="actionForm"><div class="dialog-header"><div class="heading-with-back"><button class="icon-button back-button" type="button" data-close="action" aria-label="Back to previous screen" title="Back to previous screen">${icon("back")}</button><div><span class="eyebrow">REVIEW & CONFIRM</span><h2 id="actionTitle">${title}</h2></div></div></div><div class="dialog-content">${body}<div class="error-text" id="actionError" role="alert" hidden></div></div><div class="dialog-actions"><button class="button" type="button" data-close="action">${submit ? "Cancel" : "Close"}</button>${submit ? `<button class="button primary" id="actionSubmit" type="submit">${label}</button>` : ""}</div></form>`;
    if (!$("#actionDialog").open) $("#actionDialog").showModal();
  }
  function reasonField(label = "Reason for correction") {
    return `<label class="field">${label}<textarea name="reason" required minlength="5" maxlength="600" placeholder="Explain what happened so the change can be traced."></textarea></label>`;
  }
  function visitAction() {
    const a = appt(S.selected),
      next = a.visit === "not-arrived" ? "arrived" : "completed";
    actionModal(
      next === "arrived"
        ? "Confirm patient arrival"
        : "Complete this consultation",
      `<p class="section-intro"><strong>${esc(a.patient)} · ${a.reference}</strong><br>${esc(doctor(a.doctorId).name)} · ${dateLabel(a.date)} · ${timeLabel(a.time)}</p>${notice(next === "arrived" ? "Confirm that you have checked the patient and booking details. Payment status will stay unchanged." : "Confirm that the patient has finished seeing the doctor. Documents can be uploaded afterward; this does not mark payment as received.")}`,
      next === "arrived" ? "Check in" : "Mark visit complete",
      async () => {
        await api.updateVisit(a.id, next);
        return next === "arrived"
          ? "Arrival recorded."
          : "Consultation marked complete.";
      },
    );
  }
  function cashAction() {
    const a = appt(S.selected);
    actionModal(
      "Record cash received",
      `<p class="section-intro"><strong>${esc(a.patient)} · ${a.reference}</strong><br>Record the consultation fee only after receiving cash.</p>${api.payment(a) === "failed" ? notice("An online attempt failed. Confirm there has been no later successful payment.") : ""}<label class="field">Amount received (₹)<input name="amount" type="number" min="${a.fee}" max="${a.fee}" value="${a.fee}" required readonly></label><label class="check-field"><input name="received" type="checkbox" required><span>I have received ${money(a.fee)} in cash and verified that this visit has not already been paid.</span></label>`,
      "Confirm cash received",
      async (fd) => {
        await api.recordCash(a.id, Number(fd.get("amount")));
        return "Cash receipt saved locally. Collections updated.";
      },
    );
  }
  function sessionModal(id) {
    if (!api.allowed("schedule")) return;
    if (!S.data.providers.some((d) => d.active)) {
      toast("Add an active doctor profile before creating a session.");
      if (manager()) navigate("settings", { settingsTab: "doctors" });
      return;
    }
    const s = S.data.sessions.find((s) => s.id === id),
      count = s ? api.booked(S.data, s.id) : 0;
    actionModal(
      s ? "Edit doctor session" : "Add a doctor session",
      `${count ? notice(`${count} appointments already use this session. Doctor, date and times are protected; you can change capacity.`) : '<p class="section-intro">Reserve places for patients booking through Project Health.</p>'}<div class="form-grid"><label class="field span-2">Doctor<select name="doctorId" ${count ? "disabled" : ""}>${providerOptions(s?.doctorId || S.data.providers.find((d) => d.active)?.id, false)}</select></label><label class="field">Date<input name="date" type="date" value="${s?.date || api.DAY}" min="${api.DAY}" required ${count ? "disabled" : ""}></label><label class="field">Platform booking limit<input name="capacity" type="number" value="${s?.capacity || 8}" min="${Math.max(1, count)}" max="200" step="1" required></label><label class="field">Start time<input name="start" type="time" value="${s?.start || "09:00"}" required ${count ? "disabled" : ""}></label><label class="field">End time<input name="end" type="time" value="${s?.end || "13:00"}" required ${count ? "disabled" : ""}></label></div>`,
      "Save session",
      async (fd) => {
        const data = Object.fromEntries(fd);
        if (count)
          for (const k of ["doctorId", "date", "start", "end"]) data[k] = s[k];
        await api.saveSession(data, id);
        return "Session saved locally.";
      },
    );
  }
  function uploadModal() {
    const a = appt(S.selected);
    actionModal(
      "Add a visit document",
      `<p class="section-intro"><strong>${esc(a.patient)} · ${a.reference}</strong><br>${dateLabel(a.date, true)} · ${esc(doctor(a.doctorId).name)}</p><label class="field">Document category<select name="category">${api.categories.map((c) => `<option>${c}</option>`).join("")}</select></label><div class="upload-area"><label class="field">Choose a fictional document<input id="documentFile" name="file" type="file" multiple accept="application/pdf,image/jpeg,image/png" required><small>PDF, JPG or PNG. Add files, review their order and save up to 10 MB per document.</small></label><div id="uploadPreview" hidden></div></div><label class="check-field"><input type="checkbox" name="checked" required><span>I checked that the document is readable and belongs to ${esc(a.patient)}, ${a.reference}.</span></label><p class="definition">Saved to this browser only. No patient receives this file.</p>`,
      "Save document locally",
      async (fd) => {
        try {
          await api.addDocument(
            a.id,
            await attachment.assemble(),
            fd.get("category"),
          );
          reception.uploadSaved(a.id);
        } catch (error) {
          reception.uploadFailed(a.id, "Upload failed · " + error.message);
          throw error;
        }
        S.detailTab = "documents";
        return "Document saved locally to this visit.";
      },
    );
    attachment = window.createVisitAttachment(
      $("#documentFile"),
      $("#uploadPreview"),
    );
  }
  async function viewDocument(docId, download = false) {
    const a = appt(S.selected),
      doc = a.documents.find((d) => d.id === docId);
    if (!doc) return;
    try {
      const blob = await api.getFile(a.id, docId);
      await api.logRecordAccess(
        a.id,
        download
          ? "Local visit document downloaded"
          : "Local visit document previewed",
      );
      S.data = await api.getData();
      if (download) {
        downloadBlob(blob, doc.name);
        toast("Local document download started.");
        return;
      }
      actionModal(
        "Document preview",
        `<p class="section-intro">${esc(doc.name)}<br>${esc(a.patient)} · ${a.reference} · ${esc(doc.category)}</p><div id="savedPreview" class="preview-box"></div><p class="definition">Original local file. Verify readability and patient details before using it.</p>`,
        "",
        null,
      );
      previewURL = URL.createObjectURL(blob);
      $("#savedPreview").innerHTML =
        doc.type === "application/pdf"
          ? `<iframe title="Saved PDF preview" src="${previewURL}"></iframe>`
          : `<img alt="${esc(doc.name)}" src="${previewURL}">`;
    } catch (e) {
      toast(e.message);
    }
  }
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function exportPayments() {
    if (!manager()) return;
    const safe = (v) =>
      '"' +
      String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replace(/"/g, '""') +
      '"';
    const rows = [
      [
        "Appointment",
        "Patient",
        "Channel",
        "Amount INR",
        "Result",
        "Received at ISO",
        "Reference",
      ],
      ...ledger(S.paymentPeriod).map((p) => [
        p.appointment.reference,
        p.appointment.patient,
        p.kind,
        p.amount,
        p.voided ? "voided" : p.kind === "failed" ? "failed" : "collected",
        p.at,
        p.reference,
      ]),
    ];
    downloadBlob(
      new Blob(
        ["\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
      "project-health-demo-collections.csv",
    );
    toast("Demo collection history exported.");
  }

  function supportModal(reference) {
    actionModal(
      "Get help with this record",
      `${notice("Your request will be saved locally, not sent to support.")}<div class="form-grid"><label class="field span-2">Reference<input name="reference" value="${esc(reference || "")}" maxlength="100"></label><label class="field">Issue type<select name="category"><option>Appointment issue</option><option>Missing document</option><option>Payment or settlement</option><option>Doctor schedule</option></select></label><label class="field">Callback number<input name="phone" type="tel" required minlength="10" maxlength="30" placeholder="Hospital contact number"></label><label class="field span-2">What happened?<textarea name="description" maxlength="2000" required></textarea></label></div>`,
      "Save demo request",
      async (fd) => {
        const r = await api.addSupport(Object.fromEntries(fd));
        return r.id + " saved locally. No message was sent.";
      },
    );
  }
  async function handleAction(action) {
    const a = appt(S.selected);
    if (action === "clear-filters") {
      S.search = "";
      S.doctor = "all";
      S.status = "all";
      S.department = "all";
      S.payFilter = "all";
      S.sort = "time";
      S.page = 1;
      render();
    }
    if (action === "visit-next") visitAction();
    if (action === "record-cash") cashAction();
    if (action === "correct-visit" && manager())
      actionModal(
        "Correct a visit update",
        `<p class="section-intro">${esc(a.patient)} · ${a.reference}. The original update stays in the activity history.</p><label class="field" style="margin-bottom:16px">Correct visit status<select name="visit">${Object.entries(
          visitNames,
        )
          .filter(([k]) => k !== a.visit)
          .map(([k, v]) => `<option value="${k}">${v}</option>`)
          .join("")}</select></label>${reasonField()}`,
        "Save correction",
        async (fd) => {
          await api.correctVisit(a.id, fd.get("visit"), fd.get("reason"));
          return "Visit correction saved with its reason.";
        },
      );
    if (action === "void-cash" && manager())
      actionModal(
        "Correct an incorrect cash entry",
        `${notice("<strong>This does not issue a refund.</strong> Use this only when cash was recorded by mistake. The original receipt will remain visible as voided.")}<p class="section-intro">${esc(a.patient)} · ${a.reference} · ${money(a.fee)}</p>${reasonField()}`,
        "Void incorrect entry",
        async (fd) => {
          await api.voidCash(a.id, fd.get("reason"));
          return "Incorrect cash entry voided. Collection totals updated.";
        },
      );
    if (action === "expect-document" && api.allowed("documents")) {
      const options = api.categories.filter(
        (c) =>
          !(a.expectedDocuments || []).includes(c) &&
          !a.documents.some((d) => !d.withdrawn && d.category === c),
      );
      if (!options.length) return toast("All categories are already covered.");
      actionModal(
        "Which document is expected?",
        `<p>${esc(a.patient)} · ${esc(a.reference)}</p><label class="field">Document category<select name="category">${options.map((c) => `<option>${c}</option>`).join("")}</select></label>`,
        "Add to upload list",
        async (fd) => {
          await api.expectDocument(a.id, fd.get("category"));
          return "Added to the upload list.";
        },
      );
    }
    if (action === "upload" && api.allowed("documents")) uploadModal();
    if (action === "add-session") sessionModal();
    if (action === "add-doctor" && manager())
      actionModal(
        "Add a doctor profile",
        '<div class="form-grid"><label class="field span-2">Doctor name<input name="name" required maxlength="100" placeholder="Dr. …"></label><label class="field span-2">Department<input name="department" required maxlength="100" placeholder="e.g. General medicine"></label></div><p class="definition">This adds a local bookable profile, not a login. Production profiles must use the shared doctor identity and hospital affiliation.</p>',
        "Add doctor",
        async (fd) => {
          await api.addDoctor(Object.fromEntries(fd));
          return "Doctor profile added locally. You can now add a session.";
        },
      );
    if (action === "add-team" && manager())
      actionModal(
        "Create a staff account",
        '<div class="form-grid"><label class="field span-2">Full name<input name="name" required maxlength="100" autocomplete="off"></label><label class="field span-2">Work email<input name="email" type="email" required maxlength="150" autocomplete="off"></label><label class="field span-2">Role<select name="role"><option value="frontdesk">Front desk</option><option value="manager">Hospital administrator</option></select><small>Front desk handles daily visits. Administrators also manage staff and hospital settings.</small></label><label class="field span-2">Choose a login ID<input name="loginId" required minlength="3" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false"><small>3–80 characters: letters, numbers, dots, underscores, +, - or @.</small></label><label class="field">Initial password<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label class="field">Confirm password<input name="confirmPassword" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label></div><p class="definition">Share the login ID and initial password directly with this staff member. They must change the password at first sign-in. Saved locally; no email is sent.</p>',
        "Create staff account",
        async (fd) => {
          const member = await api.addTeam(Object.fromEntries(fd));
          return "Staff account created locally. Login ID: " + member.loginId;
        },
      );
    if (action === "export-payments") exportPayments();
    if (action === "reset" && manager())
      actionModal(
        "Reset this local demo?",
        notice(
          "This removes this version’s saved changes, support drafts and local document files, then restores fictional sample data. Other projects and the earlier prototype’s data are unaffected.",
        ),
        "Reset demo",
        async () => {
          await api.reset();
          S.selected = null;
          S.grant = null;
          $("#appointmentDialog").close();
          return "Demo restored.";
        },
      );
    if (action === "simulate-access" && a.id === "a1042")
      actionModal(
        "Preview patient permission",
        `${notice("<strong>Simulation only.</strong> This does not request or record real patient consent.")}<p class="section-intro">Example patient: Ravi Kumar<br>Shared scope: one fictional visit on 12 October 2026<br>Access: preview and print · 5 minutes</p><label class="field">Demonstration sharing reference<input name="sharingReference" required maxlength="60" placeholder="DEMO-RAVI-2026"><small>Use DEMO-RAVI-2026 for this fictional patient. No real QR is scanned.</small></label><label class="check-field"><input name="simulation" type="checkbox" required><span>I understand this is a fictional permission-flow demonstration.</span></label><button type="button" class="text-button" data-action="deny-access">Simulate patient declining permission</button>`,
        "Simulate permission granted",
        async (fd) => {
          if (fd.get("sharingReference").trim() !== "DEMO-RAVI-2026")
            throw Error(
              "Sharing reference not recognised. Use the displayed fictional reference.",
            );
          S.accessDenied = null;
          await api.logRecordAccess(
            a.id,
            "Simulated patient permission granted · one fictional prior visit",
          );
          S.grant = { patientId: a.patientId, expires: Date.now() + 300000 };
          clearTimeout(grantTimer);
          grantTimer = setTimeout(() => {
            S.grant = null;
            if ($("#appointmentDialog").open && S.detailTab === "access")
              renderAppointment();
          }, 300000);
          return "Fictional access preview enabled for five minutes.";
        },
      );
    if (action === "revoke-access") {
      await api.logRecordAccess(a.id, "Simulated record permission revoked");
      S.grant = null;
      clearTimeout(grantTimer);
      await refresh();
    }
    if (action === "deny-access") {
      await api.logRecordAccess(a.id, "Simulated patient permission declined");
      S.grant = null;
      S.accessDenied = a.id;
      extras.clearDirty($("#actionForm"));
      $("#actionDialog").close();
      await refresh();
    }
    if (action === "print-record") {
      if (
        S.grant &&
        S.grant.patientId === a.patientId &&
        S.grant.expires > Date.now()
      ) {
        await api.logRecordAccess(
          a.id,
          "Print preview requested for permitted fictional visit",
        );
        window.print();
      } else {
        S.grant = null;
        renderAppointment();
        toast("Demo permission expired.");
      }
    }
  }
  function accountMenu() {
    const member = api.operator();
    actionModal(
      "Your account",
      `<h3>${esc(member.name)}</h3><p>${esc(member.role)} · ${esc(S.data.facility.branch)}</p>
      <p>${esc(member.email)}</p><div class="account-choices">
      <button type="button" class="button" data-staff-exit="lock">Lock screen</button>
      <button type="button" class="button" data-staff-exit="signout">Sign out / switch account</button></div>`,
      "",
      null,
    );
  }
  const access = window.createStaffAccess({
    api,
    esc,
    async enter(member) {
      pageHistory.length = 0;
      S.role = api.selectStaff(member.id);
      Object.assign(S, {
        view: manager() ? "overview" : "appointments",
        settingsTab: manager() ? "profile" : "policies",
        selected: null,
        detailTab: "visit",
        search: "",
        date: api.DAY,
        tab: "today",
        doctor: "all",
        status: "all",
        department: "all",
        payFilter: "all",
        sort: "time",
        page: 1,
        scheduleDoctor: "all",
        scheduleDate: "",
        paymentTab: "collections",
        settlementId: null,
        settlementSection: "summary",
        grant: null,
        accessDenied: null,
      });
      reception.reset();
      extras.resetFilters();
      await refresh();
      window.scrollTo(0, 0);
    },
    end() {
      api.clearStaff();
      clearTimeout(grantTimer);
      S.selected = null;
      S.grant = null;
      clearPreview();
      mobileClose();
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());
      $("#main").replaceChildren();
      $("#toast").hidden = true;
    },
  });
  const extras = window.createWorkspaceTools({
    api,
    S,
    navigate,
    canFinance,
    accountMenu,
    esc,
    icon,
    heading,
    notice,
    metric,
    money,
    dateLabel,
    timestamp,
    dayOf,
    doctor,
    badge,
    empty,
    manager,
    render,
    refresh,
    toast,
    actionModal,
    openAppointment,
    downloadBlob,
    supportModal,
  });
  document.addEventListener("click", async (event) => {
    const b = event.target.closest("button");
    if (!b || b.disabled) return;
    if (b.hasAttribute("data-page-back")) goBack();
    if (b.dataset.nav)
      navigate(
        b.dataset.nav,
        b.dataset.nav === "payments"
          ? { settlementId: null, settlementSection: "summary" }
          : {},
      );
    if (b.dataset.tab) {
      S.tab = b.dataset.tab;
      S.page = 1;
      S.status = "all";
      render();
    }
    if (b.dataset.metric) {
      if (S.view !== "appointments") navigate("appointments");
      S.tab = "today";
      S.date = api.DAY;
      S.status = b.dataset.metric;
      S.search = "";
      S.doctor = "all";
      S.department = "all";
      S.payFilter = "all";
      S.sort = "time";
      S.page = 1;
      render();
    }
    if (b.dataset.task) {
      S.tab = b.dataset.task === "documents" ? "documents" : "today";
      S.date = api.DAY;
      S.status = ["documents", "failed"].includes(b.dataset.task)
        ? "all"
        : b.dataset.task;
      S.search = "";
      S.doctor = "all";
      S.department = "all";
      S.payFilter = b.dataset.task === "failed" ? "failed" : "all";
      S.sort = "time";
      S.page = 1;
      render();
    }
    if (b.dataset.page) {
      S.page += Number(b.dataset.page);
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (b.dataset.open) {
      openAppointment(b.dataset.open, b.dataset.openTab);
      if (b.dataset.checkIn) visitAction();
    }
    if (b.dataset.docFilter) {
      reception.filterDocuments(b.dataset.docFilter);
      render();
    }
    if (b.dataset.staffExit) access.leave(b.dataset.staffExit === "lock");
    if (
      b.dataset.detailTab &&
      (!["documents", "access"].includes(b.dataset.detailTab) ||
        api.allowed("documents"))
    ) {
      S.detailTab = b.dataset.detailTab;
      renderAppointment();
      $("#appointmentDialog")
        .querySelector(`[data-detail-tab="${S.detailTab}"]`)
        ?.focus();
    }
    if (b.dataset.paymentTab) {
      navigate(S.view, {
        paymentTab: b.dataset.paymentTab,
        settlementId: null,
        settlementSection: "summary",
      });
    }
    if (b.dataset.settingsTab) {
      navigate(S.view, { settingsTab: b.dataset.settingsTab });
    }
    if (b.dataset.close) {
      $(
        "#" +
          (b.dataset.close === "appointment"
            ? "appointmentDialog"
            : "actionDialog"),
      ).close();
    }
    if (b.dataset.setup) {
      navigate(
        b.dataset.setup === "schedule" ? "schedules" : "settings",
        b.dataset.setup === "schedule" ? {} : { settingsTab: b.dataset.setup },
      );
    }
    if (b.dataset.finishSetup) {
      await api.finishSetup();
      await refresh();
      toast("Hospital setup reviewed.");
    }
    if (b.dataset.action) {
      try {
        await handleAction(b.dataset.action);
      } catch (e) {
        toast(e.message);
      }
    }
    if (b.dataset.editSession) sessionModal(b.dataset.editSession);
    if (b.dataset.toggleSession) {
      const session = S.data.sessions.find(
        (s) => s.id === b.dataset.toggleSession,
      );
      actionModal(
        session.open ? "Pause new bookings?" : "Reopen bookings?",
        `<p class="section-intro">${esc(doctor(session.doctorId).name)} · ${dateLabel(session.date)}<br>${timeLabel(session.start)}–${timeLabel(session.end)}</p>${notice(session.open ? `${api.booked(S.data, session.id)} existing bookings stay confirmed. No new bookings can be made while paused.` : "The remaining platform places would be available to book again.")}${session.open ? reasonField("Reason for pausing bookings") : ""}`,
        session.open ? "Pause new bookings" : "Reopen session",
        async (fd) => {
          await api.toggleSession(session.id, fd.get("reason") || "");
          return "Session updated locally. Existing appointments kept.";
        },
      );
    }
    if (b.dataset.previewDoc) await viewDocument(b.dataset.previewDoc);
    if (b.dataset.downloadDoc) await viewDocument(b.dataset.downloadDoc, true);
    if (b.dataset.withdrawDoc) {
      const a = appt(S.selected),
        doc = a.documents.find((d) => d.id === b.dataset.withdrawDoc);
      actionModal(
        "Withdraw a mistaken document",
        `<p class="section-intro">${esc(doc.name)}<br>${esc(a.patient)} · ${a.reference}</p>${notice("This removes the document from the active visit list. Its name and the withdrawal reason remain in the activity history. You can upload the correct file afterward.")}${reasonField("Reason for withdrawal")}`,
        "Withdraw document",
        async (fd) => {
          await api.withdrawDocument(a.id, doc.id, fd.get("reason"));
          return "Document withdrawn from the active visit.";
        },
      );
    }
    if (b.dataset.supportRef) supportModal(b.dataset.supportRef);
  });
  document.addEventListener("input", (event) => {
    if (event.target.id === "documentSearch") {
      reception.searchDocuments(event.target.value);
      $("#documentResults").innerHTML = reception.documentRows();
    }
    if (event.target.id === "appointmentSearch") {
      S.search = event.target.value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (event.target.id === "instructionsInput")
      $("#instructionsPreview").textContent =
        event.target.value.trim() ||
        "No arrival instructions. This section would be hidden in the patient app.";
  });
  document.addEventListener("change", (event) => {
    const { id, value } = event.target;

    if (id === "doctorFilter") {
      S.doctor = value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (id === "statusFilter") {
      S.status = value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (id === "appointmentDate") {
      S.date = value || api.DAY;
      S.page = 1;
      render();
    }
    if (id === "scheduleDoctor") {
      S.scheduleDoctor = value;
      render();
    }
    if (id === "scheduleDateFilter") {
      S.scheduleDate = value;
      render();
    }
    if (id === "departmentFilter") {
      S.department = value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (id === "paymentFilter") {
      S.payFilter = value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (id === "appointmentSort") {
      S.sort = value;
      S.page = 1;
      $("#appointmentResults").innerHTML = appointmentResults();
    }
    if (id === "reportDate") {
      S.reportDate = value || api.DAY;
      render();
    }
    if (id === "paymentPeriod") {
      S.paymentPeriod = value;
      render();
    }
  });
  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (
      ![
        "actionForm",
        "supportForm",
        "profileForm",
        "instructionsForm",
      ].includes(form.id)
    )
      return;
    event.preventDefault();
    const button =
      form.querySelector('button[type="submit"]') ||
      form.querySelector("button:not([type])");
    if (button.disabled) return;
    const original = button.textContent;
    button.disabled = true;
    button.textContent =
      form.id === "actionForm" && form.querySelector("[type=file]")
        ? "Saving document…"
        : "Saving…";
    const error = form.querySelector("[role=alert]");
    if (error) error.hidden = true;
    try {
      const fd = new FormData(form);
      let message;
      if (form.id === "actionForm") {
        if (!actionSubmit) return;
        message = await actionSubmit(fd);
        $("#actionDialog").close();
      }
      if (form.id === "supportForm") {
        const r = await api.addSupport(Object.fromEntries(fd));
        message = r.id + " saved locally. No message was sent.";
      }
      if (form.id === "profileForm") {
        await api.saveFacility({
          ...S.data.facility,
          ...Object.fromEntries(fd),
        });
        message = "Hospital profile saved locally.";
      }
      if (form.id === "instructionsForm") {
        await api.saveFacility({
          ...S.data.facility,
          instructions: fd.get("instructions"),
        });
        message = "Patient instructions saved locally.";
      }
      extras.clearDirty(form);
      await refresh();
      toast(message || "Saved locally.");
    } catch (e) {
      if (error) {
        error.textContent = e.message;
        error.hidden = false;
        error.scrollIntoView({ block: "nearest" });
      } else toast(e.message);
      S.data = await api.getData();
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });
  $("#actionDialog").addEventListener("close", () => {
    clearPreview();
    actionSubmit = null;
  });
  $("#appointmentDialog").addEventListener("close", () => {
    S.grant = null;
    clearTimeout(grantTimer);
  });
  $("#mobileMenu").addEventListener("click", () => {
    const open = $("#sidebar").classList.toggle("open");
    $("#mobileBackdrop").hidden = !open;
    $("#mobileMenu").setAttribute("aria-expanded", String(open));
    document.querySelector(".main-shell").inert = open;
    if (open) $("#sidebar").focus();
  });
  matchMedia("(max-width: 700px)").addEventListener("change", (e) => {
    if (!e.matches) mobileClose();
  });
  $("#mobileBackdrop").addEventListener("click", mobileClose);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("#sidebar").classList.contains("open")) {
      mobileClose();
      $("#mobileMenu").focus();
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === api.workspaceKey())
      toast(
        "Demo data changed in another tab. Reload this page before making another update.",
      );
  });
  $$("[data-icon]").forEach((x) => (x.innerHTML = icon(x.dataset.icon)));
  api
    .getData()
    .then(async (data) => {
      await access.restore();
    })
    .catch((e) => {
      $("#loginMessage").textContent =
        "The workspace could not open. " + e.message;
    });
})();
