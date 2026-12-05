/* Reporting and workspace review tools. All data comes through the local service adapter. */
window.createWorkspaceTools = function (ctx) {
  const {
    api,
    S,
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
  } = ctx;
  const $ = (s) => document.querySelector(s);
  const R = {
    overview: { preset: "day", from: api.DAY, to: api.DAY },
    payments: { preset: "all", from: "", to: "" },
    ledgerSearch: "",
    ledgerKind: "all",
    ledgerPage: 1,
    notificationFilter: "all",
    activitySearch: "",
    activityCategory: "all",
    activityActor: "all",
    activityDate: "",
    notificationPage: 1,
    activityPage: 1,
  };
  const labels = {
    visits: "Visit updates",
    payments: "Payments",
    documents: "Documents",
    schedule: "Schedules",
    settings: "Hospital settings",
    staff: "Staff access",
    support: "Support",
    "record-access": "Record access",
  };
  function eventCategory(label) {
    return /cash|payment/i.test(label)
      ? "payments"
      : /document/i.test(label)
        ? "documents"
        : "visits";
  }
  function events() {
    const visits = S.data.appointments.flatMap((a) =>
      a.history.map((h, i) => ({
        id: `visit-${a.id}-${i}-${h.at}`,
        at: h.at,
        actor: h.actor,
        label: h.label,
        resource: a.reference,
        category: eventCategory(h.label),
        target: a.id,
        result: "Saved locally",
      })),
    );
    const audit = (S.data.audit || []).map((e, i) => ({
      ...e,
      id: e.id || `audit-${i}-${e.at}`,
      resource: e.resource || "Hospital workspace",
      category: e.category || "schedule",
      result: e.result || "Saved locally",
    }));
    const transfers = S.data.settlements.map((s) => ({
      id: `settlement-${s.id}-${s.status}`,
      at: s.at,
      actor: "Platform · sample data",
      label:
        s.status === "completed"
          ? "Sample transfer confirmed"
          : "Sample transfer processing",
      resource: s.id,
      category: "payments",
      kind: "settlement",
      result: "Sample record",
    }));
    return [...visits, ...audit, ...transfers]
      .filter((e) => manager() || !["settings", "staff"].includes(e.category))
      .sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
  }
  function unread() {
    const read =
      S.data.notificationRead?.[api.operator().id] ||
      (["u1", "u2"].includes(api.operator().id)
        ? S.data.notificationRead?.[S.role]
        : null) ||
      [];
    return events().filter((e) => !read.includes(e.id));
  }
  function dates() {
    return [
      ...S.data.appointments.map((a) => a.date),
      ...S.data.appointments.flatMap((a) => a.payments.map((p) => dayOf(p.at))),
      ...S.data.settlements.map((s) => dayOf(s.at)),
    ].sort();
  }
  function inRange(date, key) {
    const r = R[key];
    return r.preset === "all" || (date >= r.from && date <= r.to);
  }
  function rangeLabel(key) {
    const r = R[key];
    return r.preset === "all"
      ? "All recorded dates"
      : `${dateLabel(r.from, true)} – ${dateLabel(r.to, true)}`;
  }
  function presets(preset) {
    const d = new Date(api.DAY + "T12:00:00Z");
    if (preset === "week") {
      const day = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() - day + 1);
      const from = d.toISOString().slice(0, 10);
      d.setUTCDate(d.getUTCDate() + 6);
      return { from, to: d.toISOString().slice(0, 10) };
    }
    if (preset === "month")
      return {
        from: api.DAY.slice(0, 7) + "-01",
        to: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12))
          .toISOString()
          .slice(0, 10),
      };
    if (preset === "all") {
      const a = dates();
      return { from: a[0] || api.DAY, to: a.at(-1) || api.DAY };
    }
    return { from: api.DAY, to: api.DAY };
  }
  function rangeForm(key) {
    const r = R[key];
    return `<form class="range-panel card" data-range-form="${key}"><label class="field">Reporting period<select name="preset" data-range-preset="${key}">${[
      ["day", "Demo day · 3 Nov"],
      ["week", "Demo week"],
      ["month", "Demo month"],
      ["all", "All recorded dates"],
      ["custom", "Custom dates"],
    ]
      .map(
        ([k, v]) =>
          `<option value="${k}" ${r.preset === k ? "selected" : ""}>${v}</option>`,
      )
      .join(
        "",
      )}</select></label><label class="field">From<input name="from" type="date" value="${r.from || presets("all").from}" required></label><label class="field">To<input name="to" type="date" value="${r.to || presets("all").to}" required></label><button class="button primary" type="submit">Apply period</button><span class="range-error" role="alert"></span></form>`;
  }
  function ledger() {
    return S.data.appointments.flatMap((a) =>
      a.payments.map((p) => ({ ...p, appointment: a })),
    );
  }
  function receipts(key) {
    return ledger().filter(
      (p) =>
        !p.voided &&
        ["cash", "online"].includes(p.kind) &&
        inRange(dayOf(p.at), key),
    );
  }
  function csv(name, rows) {
    const safe = (v) =>
      '"' +
      String(v ?? "")
        .replace(/^[\s]*[=+@-]/, "'$&")
        .replace(/"/g, '""') +
      '"';
    downloadBlob(
      new Blob(
        ["\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
      name,
    );
    toast("Local report exported.");
  }
  function renderOverview() {
    const rows = S.data.appointments.filter((a) => inRange(a.date, "overview")),
      paid = receipts("overview"),
      online = paid
        .filter((p) => p.kind === "online")
        .reduce((n, p) => n + p.amount, 0),
      cash = paid
        .filter((p) => p.kind === "cash")
        .reduce((n, p) => n + p.amount, 0),
      transferred = S.data.settlements
        .filter(
          (s) => s.status === "completed" && inRange(dayOf(s.at), "overview"),
        )
        .reduce((n, s) => n + s.amount, 0);
    const groups = S.data.providers
      .map((d) => ({
        doctor: d,
        count: rows.filter((a) => a.doctorId === d.id).length,
        completed: rows.filter(
          (a) => a.doctorId === d.id && a.visit === "completed",
        ).length,
      }))
      .filter((g) => g.count);
    return (
      heading(
        "ADMINISTRATION & REPORTS",
        "Hospital overview",
        "Appointments by visit date. Collections and transfers by receipt or transfer date.",
        `<button class="button" data-extra="export-overview">Export report</button>`,
      ) +
      rangeForm("overview") +
      `<p class="report-caption">${rangeLabel("overview")} · All times and date boundaries in Asia/Kolkata</p><div class="metrics">${metric("Appointments", rows.length, "Scheduled in this period", "calendar")}${metric("Not arrived", rows.filter((a) => a.visit === "not-arrived").length, "Current visit status", "clock", "amber")}${metric("Arrived", rows.filter((a) => a.visit === "arrived").length, "Awaiting completion", "users", "teal")}${metric("Completed", rows.filter((a) => a.visit === "completed").length, "Current visit status", "check", "purple")}</div><div class="two-columns"><section class="card pad"><h2>Payment status of these appointments</h2><p class="section-intro">Current status for visits scheduled in this period.</p><div class="breakdown">${[
        ["online", "Paid · Online"],
        ["cash", "Paid · Cash"],
        ["pending", "Pending"],
        ["failed", "Failed · still unpaid"],
      ]
        .map(
          ([k, v]) =>
            `<div><span>${v}</span><strong>${rows.filter((a) => api.payment(a) === k).length}</strong></div>`,
        )
        .join(
          "",
        )}<div class="total"><span>Total paid appointments</span><strong>${rows.filter((a) => ["online", "cash"].includes(api.payment(a))).length}</strong></div></div></section><section class="card pad"><h2>Money received & transferred</h2><p class="section-intro">Transactions dated within this period, even for visits on another date.</p><div class="breakdown"><div><span>Online collected</span><strong>${money(online)}</strong></div><div><span>Cash collected</span><strong>${money(cash)}</strong></div><div class="total"><span>Total collected</span><strong>${money(online + cash)}</strong></div><div><span>Confirmed transfers in this period</span><strong>${money(transferred)}</strong></div></div><p class="definition">Transfers may settle earlier receipts. Failed attempts and voided cash entries are excluded from collections.</p></section></div><section class="card pad" style="margin-top:20px"><div class="subheading" style="margin-top:0"><h2>Doctor & department activity</h2><small class="muted">Platform appointments only</small></div>${groups.length ? groups.map((g) => `<div class="workload-row"><div><strong>${esc(g.doctor.name)}</strong><small>${esc(g.doctor.department)}</small></div><div class="progress" aria-label="${g.completed} of ${g.count} consultations completed"><span style="width:${(g.completed / g.count) * 100}%"></span></div><span>${g.count} appointments · ${g.completed} completed</span></div>`).join("") : empty("No visits in this period", "Choose another reporting period.")}</section>`
    );
  }
  function filteredLedger() {
    const q = R.ledgerSearch.trim().toLowerCase();
    return ledger()
      .filter(
        (p) =>
          inRange(dayOf(p.at), "payments") &&
          (R.ledgerKind === "all" ||
            (R.ledgerKind === "voided"
              ? p.voided
              : !p.voided && p.kind === R.ledgerKind)) &&
          (!q ||
            [
              p.reference,
              p.appointment.reference,
              p.appointment.patientId,
              p.appointment.patient,
            ]
              .join(" ")
              .toLowerCase()
              .includes(q)),
      )
      .sort((a, b) => b.at.localeCompare(a.at));
  }
  function pager(key, total) {
    const pages = Math.max(1, Math.ceil(total / 8));
    R[key] = Math.min(R[key], pages);
    return `<div class="table-footer"><span>${total} records</span><div class="pager"><button aria-label="Previous page" data-extra="page" data-page-key="${key}" data-delta="-1" ${R[key] === 1 ? "disabled" : ""}>‹</button><span>Page ${R[key]} of ${pages}</span><button aria-label="Next page" data-extra="page" data-page-key="${key}" data-delta="1" ${R[key] === pages ? "disabled" : ""}>›</button></div></div>`;
  }
  function ledgerResults() {
    const all = filteredLedger(),
      footer = pager("ledgerPage", all.length);
    return (
      (all.length
        ? all
            .slice((R.ledgerPage - 1) * 8, R.ledgerPage * 8)
            .map(
              (p) =>
                `<div class="settlement-row"><div><button class="text-button" data-extra="transaction" data-id="${esc(p.id)}">${esc(p.reference)}</button><small>${p.appointment.reference} · ${esc(p.appointment.patient)} · ${timestamp(p.at)}</small><small>${esc(p.actor)}</small></div><div class="settlement-right"><strong>${money(p.amount)}</strong>${badge(p.voided ? "paused" : p.kind, p.voided ? "Voided · not collected" : p.kind === "failed" ? "Failed · not collected" : p.kind === "online" ? "Paid · Online" : "Paid · Cash")}</div></div>`,
            )
            .join("")
        : empty(
            "No matching transactions",
            "Change the search, payment filter or reporting period.",
          )) + footer
    );
  }
  function renderPayments() {
    const valid = receipts("payments"),
      online = valid
        .filter((p) => p.kind === "online")
        .reduce((n, p) => n + p.amount, 0),
      cash = valid
        .filter((p) => p.kind === "cash")
        .reduce((n, p) => n + p.amount, 0),
      allOnline = ledger()
        .filter((p) => p.kind === "online" && !p.voided)
        .reduce((n, p) => n + p.amount, 0),
      settled = S.data.settlements
        .filter((s) => s.status === "completed")
        .reduce((n, s) => n + s.amount, 0),
      transfers = S.data.settlements.filter((s) =>
        inRange(dayOf(s.at), "payments"),
      );
    return (
      heading(
        "COLLECTIONS & TRANSFERS",
        "Payments & settlements",
        "Search receipts, inspect a transfer, and understand what each total includes.",
      ) +
      rangeForm("payments") +
      `<p class="report-caption">${rangeLabel("payments")} · Receipt and transfer dates in IST</p><div class="metrics">${metric("Online collected", money(online), "Receipts in this period", "wallet")}${metric("Cash collected", money(cash), "Receipts in this period", "wallet", "teal")}${metric("Total collected", money(online + cash), "Online + cash in this period", "chart", "purple")}${metric("Awaiting settlement", money(allOnline - settled), "All dates · includes processing", "clock", "amber")}</div><div class="tabs"><button class="tab ${S.paymentTab === "collections" ? "active" : ""}" data-payment-tab="collections" aria-pressed="${S.paymentTab === "collections"}">Collection history</button><button class="tab ${S.paymentTab === "settlements" ? "active" : ""}" data-payment-tab="settlements" aria-pressed="${S.paymentTab === "settlements"}">Online settlements</button></div>${
        S.paymentTab === "collections"
          ? `<div class="filters report-filters"><label class="search">${icon("search")}<span class="sr-only">Search transactions</span><input id="ledgerSearch" type="search" value="${esc(R.ledgerSearch)}" placeholder="Transaction, appointment or patient reference"></label><label><span class="sr-only">Payment result</span><select id="ledgerKind">${[
              ["all", "All payment results"],
              ["online", "Paid online"],
              ["cash", "Paid cash"],
              ["failed", "Failed attempt"],
              ["voided", "Voided cash entry"],
            ]
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${R.ledgerKind === k ? "selected" : ""}>${v}</option>`,
              )
              .join(
                "",
              )}</select></label><button class="button" data-extra="export-ledger">Export filtered CSV</button></div><section class="card" id="ledgerResults" aria-live="polite">${ledgerResults()}</section>`
          : `${notice("Sample transfers only. Settlement frequency, fees, refunds and cut-offs remain team decisions. Cash never enters platform settlement totals.")}<div class="two-columns"><section class="card pad"><h2>All-date online balance</h2><div class="breakdown"><div><span>Confirmed online receipts</span><strong>${money(allOnline)}</strong></div><div><span>Confirmed transferred</span><strong>${money(settled)}</strong></div><div class="total"><span>Awaiting settlement</span><strong>${money(allOnline - settled)}</strong></div></div><p class="definition">This balance always includes all recorded dates. Processing transfers remain outstanding until completion. Examples assume no deductions.</p></section><section class="card"><div class="card-heading"><div><h2>Transfers dated in selected period</h2><p>${rangeLabel("payments")}</p></div></div>${transfers.map((s) => `<div class="settlement-row"><div><button class="text-button" data-extra="settlement" data-id="${s.id}">${s.id} · View breakdown</button><small>${timestamp(s.at)}</small><small>${s.paymentIds.length} online receipts</small></div><div class="settlement-right"><strong>${money(s.amount)}</strong>${badge(s.status === "completed" ? "online" : "pending", s.status === "completed" ? "Transfer completed" : "Processing")}</div></div>`).join("") || empty("No transfers in this period", "The all-date balance remains visible for context.")}</section></div>`
      }<p class="definition">Refund and dispute handling is pending agreement. A failed attempt is not a collection; a cash correction is not a refund.</p>`
    );
  }
  function transactionModal(id) {
    if (!ctx.canFinance()) return;
    const p = ledger().find((p) => p.id === id);
    if (!p) return;
    const s = S.data.settlements.find((s) => s.paymentIds.includes(id));
    actionModal(
      "Transaction details",
      `<dl class="detail-grid two-detail"><div><dt>Reference</dt><dd>${esc(p.reference)}</dd></div><div><dt>Amount</dt><dd>${money(p.amount)}</dd></div><div><dt>Appointment</dt><dd>${p.appointment.reference}</dd></div><div><dt>Patient</dt><dd>${esc(p.appointment.patient)} · ${p.appointment.patientId}</dd></div><div><dt>Recorded at</dt><dd>${timestamp(p.at)}</dd></div><div><dt>Recorded by</dt><dd>${esc(p.actor)}</dd></div></dl>${notice(p.voided ? "Voided entry · not included in collections. Reason: " + esc(p.voidReason) : p.kind === "failed" ? "Failed online attempt · no money collected." : p.kind === "cash" ? "Cash received by the hospital. Not part of platform settlement." : s ? `Online payment confirmed. Transfer ${s.id}: ${s.status}.` : "Online payment confirmed. Not yet assigned to a sample transfer.")}<button type="button" class="button" data-extra="open-related" data-id="${p.appointment.id}">Open appointment</button>`,
      "",
      null,
    );
  }
  function settlementModal(id) {
    if (!ctx.canFinance()) return;
    const s = S.data.settlements.find((s) => s.id === id);
    if (!s) return;
    const receipts = ledger().filter((p) => s.paymentIds.includes(p.id)),
      gross = receipts.reduce((n, p) => n + p.amount, 0);
    actionModal(
      "Settlement breakdown",
      `<h3>${s.id}</h3><p class="section-intro">${s.status === "completed" ? "Confirmed transfer" : "Processing · not yet confirmed"}<br>${timestamp(s.at)}</p><div class="breakdown"><div><span>Online receipt count</span><strong>${receipts.length}</strong></div><div><span>Gross amount</span><strong>${money(gross)}</strong></div><div><span>Deductions</span><strong>₹0 · demo assumption</strong></div><div class="total"><span>Net transfer amount</span><strong>${money(s.amount)}</strong></div></div><p class="definition">Transfer reference: ${esc(s.reference || "Not available until confirmation")}<br>Expected transfer time: not promised; schedule still to be agreed.</p><div class="subheading"><h3>Included receipts</h3></div>${receipts.map((p) => `<div class="receipt-row"><span>${esc(p.reference)}<small>${p.appointment.reference} · ${timestamp(p.at)}</small></span><strong>${money(p.amount)}</strong></div>`).join("")}<button type="button" class="text-button" data-extra="settlement-help" data-id="${s.id}">Ask support about this transfer</button>`,
      "",
      null,
    );
  }
  function notificationResults() {
    const read =
        S.data.notificationRead?.[api.operator().id] ||
        (["u1", "u2"].includes(api.operator().id)
          ? S.data.notificationRead?.[S.role]
          : null) ||
        [],
      all = events().filter(
        (e) => R.notificationFilter !== "unread" || !read.includes(e.id),
      ),
      footer = pager("notificationPage", all.length);
    return (
      (all.length
        ? all
            .slice((R.notificationPage - 1) * 8, R.notificationPage * 8)
            .map(
              (e) =>
                `<article class="notice-row ${read.includes(e.id) ? "" : "unread"}"><span class="notice-symbol">${icon(e.category === "payments" ? "wallet" : e.category === "schedule" ? "clock" : "info")}</span><div><strong>${esc(labels[e.category] || "Workspace update")}</strong><p>${esc(e.resource)} · ${e.kind === "settlement" ? esc(e.label) : "Local record updated"}</p><small>${timestamp(e.at)} · ${read.includes(e.id) ? "Read" : "Unread"}</small><div class="button-row">${!read.includes(e.id) ? `<button class="text-button" data-extra="read-notice" data-id="${esc(e.id)}">Mark read</button>` : ""}<button class="text-button" data-extra="open-notice" data-id="${esc(e.id)}">View related record</button></div></div></article>`,
            )
            .join("")
        : empty("You’re all caught up", "No notifications match this view.")) +
      footer
    );
  }
  function renderNotifications() {
    return (
      heading(
        "WORKSPACE UPDATES",
        "Notifications",
        "Local activity only. No notifications are sent to patients.",
        `<button class="button" data-extra="read-all" ${unread().length ? "" : "disabled"}>Mark all read</button>`,
      ) +
      `<div class="tabs"><button class="tab ${R.notificationFilter === "all" ? "active" : ""}" data-extra="notices-all">All updates</button><button class="tab ${R.notificationFilter === "unread" ? "active" : ""}" data-extra="notices-unread">Unread (${unread().length})</button></div><section class="card" id="notificationResults">${notificationResults()}</section>`
    );
  }
  function activityRows() {
    const q = R.activitySearch.toLowerCase();
    return events().filter(
      (e) =>
        (R.activityCategory === "all" || e.category === R.activityCategory) &&
        (R.activityActor === "all" || e.actor === R.activityActor) &&
        (!R.activityDate || dayOf(e.at) === R.activityDate) &&
        (!q ||
          [e.label, e.resource, e.actor].join(" ").toLowerCase().includes(q)),
    );
  }
  function activityResults() {
    const all = activityRows(),
      footer = pager("activityPage", all.length);
    return (
      (all.length
        ? all
            .slice((R.activityPage - 1) * 8, R.activityPage * 8)
            .map(
              (e) =>
                `<div class="activity-row"><div><strong>${esc(e.label)}</strong><small>${esc(e.actor)} · ${timestamp(e.at)}</small><small>${esc(e.resource)} · ${esc(labels[e.category] || "Workspace")} · ${esc(e.result)}</small></div>${e.target ? `<button class="button small" data-open="${e.target}">Open visit</button>` : ""}</div>`,
            )
            .join("")
        : empty(
            "No matching activity",
            "Clear a filter or search for a different reference.",
          )) + footer
    );
  }
  function renderActivity() {
    return (
      heading(
        "TRACEABILITY",
        "Hospital activity",
        "Who changed what, when, and which record was affected.",
      ) +
      notice(
        "Local demonstration history. Production audit records must be generated and protected by the shared backend.",
      ) +
      `<div class="filters report-filters"><label class="search">${icon("search")}<span class="sr-only">Search activity</span><input id="activitySearch" type="search" value="${esc(R.activitySearch)}" placeholder="Search action, staff or record"></label><label><span class="sr-only">Activity category</span><select id="activityCategory"><option value="all">All actions</option>${Object.entries(
        labels,
      )
        .map(
          ([k, v]) =>
            `<option value="${k}" ${R.activityCategory === k ? "selected" : ""}>${v}</option>`,
        )
        .join(
          "",
        )}</select></label><label><span class="sr-only">Staff member</span><select id="activityActor"><option value="all">All staff</option>${[...new Set(events().map((e) => e.actor))].map((a) => `<option value="${esc(a)}" ${R.activityActor === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></label><label><span class="sr-only">Activity date</span><input id="activityDate" type="date" value="${R.activityDate}"></label><button class="button" data-extra="clear-activity">Clear filters</button></div><section class="card" id="activityResults">${activityResults()}</section>`
    );
  }
  function supportDetails(id) {
    const r = S.data.support.find((r) => r.id === id);
    if (!r) return;
    actionModal(
      "Support request " + r.id,
      `${notice("Saved on this device only. No support agent has received this request.")}<h3>${esc(r.category)}</h3><p>${esc(r.description)}</p><p class="definition">${esc(r.reference || "No reference provided")} · Callback: ${esc(r.phone)}<br>${timestamp(r.at)}</p><div class="subheading"><h3>Local message history</h3></div>${(r.messages || []).map((m) => `<div class="policy"><strong>${esc(m.actor)}</strong><p>${esc(m.text)}</p><small class="muted">${timestamp(m.at)}</small></div>`).join("") || '<p class="definition">No follow-up messages yet.</p>'}<label class="field">Add a follow-up<textarea name="message" required maxlength="2000"></textarea></label><button type="button" class="text-button" data-extra="simulate-support" data-id="${r.id}">Generate a clearly labelled example reply</button>`,
      "Save local follow-up",
      async (fd) => {
        await api.addSupportMessage(r.id, fd.get("message"));
        return "Follow-up saved locally. Nothing was sent.";
      },
    );
  }
  function staffDetails(id) {
    if (!manager()) return;
    const m = S.data.team.find((m) => m.id === id);
    if (!m) return;
    actionModal(
      "Staff access",
      `<p class="section-intro">Changes affect this local preview only. Previous actions remain in the activity history.</p><div class="form-grid"><label class="field span-2">Name<input name="name" value="${esc(m.name)}" required maxlength="100"></label><label class="field span-2">Email<input name="email" type="email" value="${esc(m.email || "")}" maxlength="150"></label><label class="field">Role<select name="role"><option value="frontdesk" ${m.role === "Front desk" ? "selected" : ""}>Front desk</option><option value="manager" ${m.role === "Hospital administrator" ? "selected" : ""}>Hospital administrator</option></select></label><label class="field">Account state<select name="active"><option value="yes" ${!m.status.startsWith("Deactivated") ? "selected" : ""}>Active demo account</option><option value="no" ${m.status.startsWith("Deactivated") ? "selected" : ""}>Deactivated demo account</option></select></label></div><fieldset class="permission-fields" ${m.role === "Front desk" ? "" : "hidden"}><legend>Front desk permissions</legend>${[
        ["documents", "Manage visit documents"],
        ["cash", "Record cash received"],
        ["schedule", "Change doctor schedules"],
      ]
        .map(
          ([key, label]) =>
            `<label class="check-field"><input type="checkbox" name="${key}" ${(m.permissions?.[key] ?? key !== "schedule") ? "checked" : ""}>${label}</label>`,
        )
        .join(
          "",
        )}</fieldset><label class="check-field"><input type="checkbox" required><span>I reviewed the role and account state for this staff member.</span></label>`,
      id === api.operator().id ? "" : "Save staff access",
      id === api.operator().id
        ? null
        : async (fd) => {
            await api.updateTeam(id, {
              name: fd.get("name"),
              email: fd.get("email"),
              role: fd.get("role"),
              permissions: Object.fromEntries(
                ["documents", "cash", "schedule"].map((k) => [k, fd.has(k)]),
              ),
              active: fd.get("active") === "yes",
            });
            return "Staff access saved locally.";
          },
    );
  }
  function affiliationDetails(id) {
    if (!manager()) return;
    const d = doctor(id),
      sessions = S.data.sessions.filter(
        (s) => s.doctorId === id && s.date >= api.DAY,
      ),
      booked = sessions.reduce((n, s) => n + api.booked(S.data, s.id), 0);
    actionModal(
      "Doctor–hospital affiliation",
      `<h3>${esc(d.name)}</h3><p class="section-intro">${esc(d.department)} · ${esc(S.data.facility.name)}<br>Doctor ID: ${esc(d.id)} · Hospital ID: ${esc(S.data.facility.id)}</p>${notice(d.active ? `Pausing this affiliation stops new bookings in its ${sessions.length} published sessions. ${booked} existing bookings remain unchanged. The doctor’s identity is retained.` : "Activating this affiliation allows schedules to be managed again. Paused sessions stay paused until reopened individually.")}<label class="field">Reason<textarea name="reason" minlength="5" maxlength="600" required></textarea></label>`,
      d.active ? "Pause hospital affiliation" : "Activate hospital affiliation",
      async (fd) => {
        await api.updateAffiliation(id, !d.active, fd.get("reason"));
        return "Hospital affiliation updated. Existing bookings retained.";
      },
    );
  }
  function scheduleDetails(id) {
    const s = S.data.sessions.find((s) => s.id === id);
    if (!s) return;
    const a = S.data.appointments.filter((a) => a.sessionId === id);
    actionModal(
      "Appointments in this session",
      `<h3>${esc(doctor(s.doctorId).name)}</h3><p class="section-intro">${dateLabel(s.date, true)} · ${s.start}–${s.end} IST<br>Platform capacity: ${s.capacity} · Booked: ${a.length}</p>${s.pauseReason ? notice("Pause reason: " + esc(s.pauseReason)) : ""}${a.map((a) => `<div class="settings-row"><div><strong>${esc(a.patient)}</strong><small>${a.reference} · ${a.time} · ${esc(a.visit)}</small></div><button type="button" class="button small" data-extra="open-related" data-id="${a.id}">Open visit</button></div>`).join("") || empty("No bookings in this session", "The capacity is available when bookings are open.")}`,
      "",
      null,
    );
  }
  function augment() {
    if (S.view === "overview" && manager() && !S.data.facility.setupReviewed) {
      const panel = document.createElement("details");
      panel.className = "setup-panel card";
      panel.innerHTML = `<summary>Review hospital setup</summary>
        <p>Check these details before accepting platform bookings.</p>
        <div class="button-row">${[
          ["profile", "Hospital details"],
          ["doctors", "Participating doctors"],
          ["schedule", "Booking availability"],
          ["team", "Reception staff"],
        ]
          .map(
            ([key, label]) =>
              `<button class="button" data-setup="${key}">${label}</button>`,
          )
          .join("")}</div>
        <button class="text-button" data-finish-setup="yes">Mark setup reviewed</button>`;
      document.querySelector("#main .page-heading").after(panel);
    }
    const unreadButton = $("#notificationButton");
    if (unreadButton) {
      unreadButton.setAttribute(
        "aria-label",
        `Notifications, ${unread().length} unread`,
      );
      $("#unreadCount").textContent = unread().length;
    }
    if (S.view === "appointments") {
      const filters = $("#main .filters");
      if (filters && !$("#extraAppointmentFilters"))
        filters.insertAdjacentHTML(
          "afterend",
          `<details class="extra-filters" id="extraAppointmentFilters" ${S.department !== "all" || S.payFilter !== "all" || S.sort !== "time" ? "open" : ""}><summary>More filters & sorting${S.department !== "all" || S.payFilter !== "all" ? " · Active" : ""}</summary><div class="filters"><label class="field">Department<select id="departmentFilter"><option value="all">All departments</option>${[...new Set(S.data.providers.map((d) => d.department))].map((d) => `<option value="${esc(d)}" ${S.department === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label><label class="field">Payment status<select id="paymentFilter">${[
            ["all", "All payments"],
            ["pending", "Pending"],
            ["failed", "Failed"],
            ["online", "Paid online"],
            ["cash", "Paid cash"],
          ]
            .map(
              ([k, v]) =>
                `<option value="${k}" ${S.payFilter === k ? "selected" : ""}>${v}</option>`,
            )
            .join(
              "",
            )}</select></label><label class="field">Sort appointments<select id="appointmentSort">${[
            ["time", "Time · earliest first"],
            ["time-desc", "Time · latest first"],
            ["patient", "Patient name A–Z"],
          ]
            .map(
              ([k, v]) =>
                `<option value="${k}" ${S.sort === k ? "selected" : ""}>${v}</option>`,
            )
            .join(
              "",
            )}</select></label><button class="button" data-action="clear-filters">Reset filters</button></div></details>`,
        );
    }
    if (S.view === "schedules") {
      $("#main .filters")?.insertAdjacentHTML(
        "beforeend",
        `<label class="field">Date<input id="scheduleDateFilter" type="date" value="${S.scheduleDate || ""}"></label><button class="button small" data-extra="all-schedules">All dates</button>`,
      );
      document.querySelectorAll("[data-session]").forEach((b) => {
        b.querySelector(".button-row").insertAdjacentHTML(
          "beforeend",
          `<button class="button small" data-extra="session-details" data-id="${b.dataset.session}">View bookings</button><button class="text-button" data-support-ref="${b.dataset.session}">Report doctor unavailable</button>`,
        );
      });
    }
    if (S.view === "settings" && manager() && S.settingsTab === "team")
      document
        .querySelectorAll(".settings-content>.settings-row")
        .forEach((row, i) => {
          const m = S.data.team[i];
          row.insertAdjacentHTML(
            "beforeend",
            `<button class="button small" data-extra="staff" data-id="${m.id}" ${m.id === api.operator().id ? 'disabled title="Current demo operator"' : ""}>Manage access</button>`,
          );
        });
    if (S.view === "settings" && manager() && S.settingsTab === "doctors")
      document
        .querySelectorAll(".settings-content>.settings-row")
        .forEach((row, i) => {
          const d = S.data.providers[i];
          row.querySelector(".badge").outerHTML = badge(
            d.active ? "online" : "paused",
            d.active ? "Affiliation active" : "Affiliation paused",
          );
          row.insertAdjacentHTML(
            "beforeend",
            `<button class="button small" data-extra="affiliation" data-id="${d.id}">Manage affiliation</button><button class="button small" data-extra="doctor-fee" data-id="${d.id}">${d.fee === undefined ? "Set fee" : "Fee · " + money(d.fee)}</button>`,
          );
        });
    if (S.view === "help")
      document.querySelectorAll("#main .stack .policy").forEach((card, i) => {
        const r = S.data.support.slice().reverse()[i];
        if (r)
          card.insertAdjacentHTML(
            "beforeend",
            `<button class="text-button" data-extra="support-details" data-id="${r.id}">View request & messages</button>`,
          );
      });
  }
  let discardNext = null;
  const discard = document.createElement("dialog");
  discard.id = "discardDialog";
  discard.className = "action-dialog";
  discard.setAttribute("aria-labelledby", "discardTitle");
  discard.innerHTML =
    '<div class="dialog-header"><h2 id="discardTitle">Leave without saving?</h2></div><div class="dialog-content"><p>Your changes on this form have not been saved. Keep editing, or discard them and continue.</p></div><div class="dialog-actions"><button class="button primary" data-extra="keep-editing">Keep editing</button><button class="button danger" data-extra="discard">Discard changes</button></div>';
  document.body.append(discard);
  const dirtyForms = () => [
    ...document.querySelectorAll('form[data-dirty="true"]'),
  ];
  function clearDirty(form) {
    if (form) delete form.dataset.dirty;
  }
  function requestDiscard(next, forms = dirtyForms()) {
    discardNext = () => {
      forms.forEach(clearDirty);
      next();
    };
    discard.showModal();
  }
  document.addEventListener("input", (e) => {
    const f = e.target.closest(
      "#profileForm,#instructionsForm,#supportForm,#actionForm",
    );
    if (f) f.dataset.dirty = "true";
  });
  document.addEventListener("change", (e) => {
    const f = e.target.closest(
      "#profileForm,#instructionsForm,#supportForm,#actionForm",
    );
    if (f) f.dataset.dirty = "true";
  });
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(
        '[data-nav],[data-settings-tab],[data-close],a.brand,[data-extra="account"],[data-extra="support-details"],[data-extra="simulate-support"]',
      );
      if (!b) return;
      const forms =
        b.dataset.close || b.dataset.extra === "simulate-support"
          ? dirtyForms().filter((f) => f.closest("#actionDialog"))
          : dirtyForms().filter((f) => f.closest("#main"));
      if (forms.length) {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestDiscard(() => b.click(), forms);
      }
    },
    true,
  );
  $("#actionDialog").addEventListener("cancel", (e) => {
    const forms = dirtyForms().filter((f) => f.closest("#actionDialog"));
    if (forms.length) {
      e.preventDefault();
      requestDiscard(() => $("#actionDialog").close(), forms);
    }
  });
  window.addEventListener("beforeunload", (e) => {
    if (dirtyForms().length) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target;
    if (f.dataset.rangeForm) {
      e.preventDefault();
      const fd = new FormData(f),
        from = fd.get("from"),
        to = fd.get("to");
      if (from > to) {
        f.querySelector("[role=alert]").textContent =
          "The end date must be on or after the start date.";
        return;
      }
      const key = f.dataset.rangeForm;
      R[key] = { preset: fd.get("preset"), from, to };
      R.ledgerPage = 1;
      render();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("#actionForm select[name=role]")) {
      const box = e.target.form.querySelector(".permission-fields");
      if (box) box.hidden = e.target.value !== "frontdesk";
    }
    if (e.target.dataset.rangePreset) {
      const key = e.target.dataset.rangePreset,
        v = e.target.value;
      if (v !== "custom") {
        const p = presets(v),
          f = e.target.form;
        f.elements.from.value = p.from;
        f.elements.to.value = p.to;
      }
    }
    if (e.target.matches("[data-range-form] input[type=date]"))
      e.target.form.elements.preset.value = "custom";
    if (e.target.id === "ledgerKind") {
      R.ledgerKind = e.target.value;
      R.ledgerPage = 1;
      $("#ledgerResults").innerHTML = ledgerResults();
    }
    const activityKeys = {
      activityCategory: "activityCategory",
      activityActor: "activityActor",
      activityDate: "activityDate",
    };
    if (activityKeys[e.target.id]) {
      R[activityKeys[e.target.id]] = e.target.value;
      R.activityPage = 1;
      $("#activityResults").innerHTML = activityResults();
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "ledgerSearch") {
      R.ledgerSearch = e.target.value;
      R.ledgerPage = 1;
      $("#ledgerResults").innerHTML = ledgerResults();
    }
    if (e.target.id === "activitySearch") {
      R.activitySearch = e.target.value;
      R.activityPage = 1;
      $("#activityResults").innerHTML = activityResults();
    }
  });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-extra]");
    if (!b || b.disabled) return;
    const action = b.dataset.extra,
      id = b.dataset.id;
    try {
      if (action === "keep-editing") {
        discardNext = null;
        discard.close();
      }
      if (action === "discard") {
        const fn = discardNext;
        discardNext = null;
        discard.close();
        fn?.();
      }
      if (action === "account") ctx.accountMenu();
      if (action === "transaction") transactionModal(id);
      if (action === "settlement") settlementModal(id);
      if (action === "open-related") {
        $("#actionDialog").close();
        openAppointment(id);
      }
      if (action === "settlement-help") {
        $("#actionDialog").close();
        setTimeout(() => ctx.supportModal(id), 0);
      }
      if (action === "export-ledger" && ctx.canFinance())
        csv("hospital-collections.csv", [
          [
            "Transaction",
            "Appointment",
            "Patient reference",
            "Receipt timestamp ISO",
            "Channel",
            "Amount INR",
            "Result",
          ],
          ...filteredLedger().map((p) => [
            p.reference,
            p.appointment.reference,
            p.appointment.patientId,
            p.at,
            p.kind,
            p.amount,
            p.voided ? "Voided" : p.kind === "failed" ? "Failed" : "Collected",
          ]),
        ]);
      if (action === "export-overview" && manager())
        csv("hospital-appointment-report.csv", [
          [
            "Appointment",
            "Visit date",
            "Doctor",
            "Department",
            "Visit status",
            "Payment status",
          ],
          ...S.data.appointments
            .filter((a) => inRange(a.date, "overview"))
            .map((a) => [
              a.reference,
              a.date,
              doctor(a.doctorId).name,
              doctor(a.doctorId).department,
              a.visit,
              api.payment(a),
            ]),
        ]);
      if (action === "notices-all" || action === "notices-unread") {
        R.notificationFilter = action === "notices-all" ? "all" : "unread";
        R.notificationPage = 1;
        render();
      }
      if (action === "read-notice" || action === "read-all") {
        await api.markNotificationsRead(
          action === "read-all" ? unread().map((e) => e.id) : [id],
        );
        await refresh();
      }
      if (action === "open-notice") {
        const entry = events().find((e) => e.id === id);
        if (!entry) return;
        await api.markNotificationsRead([id]);
        await refresh();
        if (entry.target) openAppointment(entry.target);
        else if (entry.kind === "settlement") settlementModal(entry.resource);
        else if (entry.category === "schedule") {
          S.view = "schedules";
          render();
        } else if (entry.category === "support") {
          S.view = "help";
          render();
        } else if (entry.category === "record-access") {
          const a = S.data.appointments.find(
            (a) => a.reference === entry.resource,
          );
          if (a) openAppointment(a.id, "access");
        } else if (!manager()) {
          ctx.navigate(entry.category === "support" ? "help" : "appointments");
        } else {
          S.view = "settings";
          S.settingsTab = entry.category === "staff" ? "team" : "profile";
          render();
        }
      }
      if (action === "page") {
        const key = b.dataset.pageKey;
        R[key] += Number(b.dataset.delta);
        if (key === "ledgerPage")
          $("#ledgerResults").innerHTML = ledgerResults();
        if (key === "activityPage")
          $("#activityResults").innerHTML = activityResults();
        if (key === "notificationPage")
          $("#notificationResults").innerHTML = notificationResults();
      }
      if (action === "clear-activity") {
        R.activityCategory = "all";
        R.activitySearch = "";
        R.activityActor = "all";
        R.activityDate = "";
        R.activityPage = 1;
        render();
      }
      if (action === "staff") staffDetails(id);
      if (action === "doctor-fee" && manager()) {
        const d = doctor(id);
        actionModal(
          "Consultation fee",
          `<p>${esc(d.name)} · Future platform bookings</p>
          <label class="field">Fee in rupees<input name="fee" type="number" min="0" step="1" required value="${d.fee ?? ""}"></label>
          <p>Existing bookings keep their agreed price.</p>`,
          "Save fee",
          async (fd) => {
            await api.setDoctorFee(id, fd.get("fee"));
            return "Fee saved for future bookings.";
          },
        );
      }
      if (action === "affiliation") affiliationDetails(id);
      if (action === "session-details") scheduleDetails(id);
      if (action === "all-schedules") {
        S.scheduleDate = "";
        render();
      }
      if (action === "support-details") supportDetails(id);
      if (action === "simulate-support") {
        await api.addSupportMessage(id, "", true);
        await refresh();
        supportDetails(id);
      }
    } catch (error) {
      toast(error.message);
    }
  });
  function resetFilters() {
    Object.assign(R, {
      ledgerSearch: "",
      ledgerKind: "all",
      ledgerPage: 1,
      notificationFilter: "all",
      activitySearch: "",
      activityCategory: "all",
      activityActor: "all",
      activityDate: "",
      notificationPage: 1,
      activityPage: 1,
    });
  }
  return {
    resetFilters,
    renderOverview,
    renderPayments,
    renderNotifications,
    renderActivity,
    augment,
    clearDirty,
    unread,
  };
};
