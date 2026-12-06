/* Hospital-facing settlement views. Every money-changing action below is an explicit local simulation. */
window.createPaymentsViews = function (ctx) {
  const {
    api,
    S,
    esc,
    icon,
    heading,
    notice,
    empty,
    dateLabel,
    render,
    refresh,
    toast,
    rangeForm,
    rangeLabel,
    inRange,
    navigate,
    openAppointment,
    collectionMarkup,
    csv,
  } = ctx;
  const timestamp = (value) =>
    new Date(value).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) + " IST";
  const fmt = (n) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: n % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(n / 100);
  const labels = {
    pending: "Pending",
    partial: "Partially settled",
    processing: "Processing",
    completed: "Completed",
    failed: "Failed",
  };
  let filter = "all",
    query = "",
    page = 1,
    active = null,
    busy = false;
  const dialog = document.createElement("dialog");
  dialog.id = "settlementPaymentDialog";
  dialog.className = "action-dialog payment-dialog";
  dialog.setAttribute("aria-labelledby", "settlementPaymentTitle");
  document.body.append(dialog);
  const stateBadge = (status) =>
    `<span class="settlement-badge status-${status}">${labels[status]}</span>`;
  const batches = () => api.getSettlements();
  const current = () => batches().find((b) => b.id === S.settlementId);
  const sum = (rows, key) => rows.reduce((n, b) => n + b[key], 0);
  function go(tab, id = null, section = "summary") {
    navigate("payments", {
      paymentTab: tab,
      settlementId: id,
      settlementSection: section,
    });
  }
  function stats(all) {
    const rows = all.filter((b) => inRange(b.collectionDate, "payments")),
      online = sum(
        rows.filter((b) => b.channel === "online"),
        "gross",
      ),
      cash = sum(
        rows.filter((b) => b.channel === "cash"),
        "gross",
      );
    const card = (label, value, note, tab, symbol) =>
      `<button class="metric payment-summary" data-payment-open="${tab}"><span class="metric-label">${label}</span><span class="metric-icon">${icon(symbol)}</span><strong>${fmt(value)}</strong><small>${note}</small><span class="summary-link">View details</span></button>`;
    return `<div class="metrics payment-metrics">${card("Online collected", online, "Before platform fees · selected dates", "settlements", "wallet")}${card("Cash collected", cash, "Received at hospital · selected dates", "cash", "wallet")}${card("Total collected", online + cash, "Online + cash · selected dates", "collections", "chart")}${card(
      "Awaiting settlement",
      sum(
        all.filter((b) => b.channel === "online"),
        "outstanding",
      ),
      "To hospital · all collection dates",
      "settlements",
      "clock",
    )}</div>`;
  }
  function list(all, channel) {
    const selected = all.filter(
      (b) => b.channel === channel && inRange(b.collectionDate, "payments"),
    );
    const matched = selected.filter(
      (b) =>
        (filter === "all" || b.status === filter) &&
        (!query ||
          [
            b.id,
            b.collectionDate,
            ...b.receipts.map((r) => r.appointmentReference),
          ]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase())),
    );
    const pages = Math.max(1, Math.ceil(matched.length / 6));
    page = Math.min(page, pages);
    const cards = matched
      .slice((page - 1) * 6, page * 6)
      .map(
        (b) =>
          `<article class="settlement-card"><div class="settlement-card-top"><div><small>COLLECTED ON</small><h3>${dateLabel(b.collectionDate, true)}</h3><span class="settlement-reference">${esc(b.id)}</span></div>${stateBadge(b.status)}</div><div class="settlement-facts"><div><span>Appointments</span><button class="text-button" data-payment-batch="${esc(b.id)}" data-payment-section="appointments">${b.count} paid ${b.count === 1 ? "appointment" : "appointments"}</button></div><div><span>Total collected</span><strong>${fmt(b.gross)}</strong></div><div><span>Platform fees</span><strong>${fmt(b.fee)}</strong></div><div><span>${channel === "cash" ? "Paid to Project Health" : "Transferred to hospital"}</span><strong>${fmt(b.paid)}</strong></div></div><div class="settlement-card-bottom"><div><span>${b.outstanding ? (channel === "cash" ? "Awaiting payment" : "Awaiting settlement") : "Fully settled"}</span><strong>${fmt(b.outstanding)}</strong>${b.processing ? `<small>${fmt(b.processing)} processing · not yet confirmed</small>` : ""}${b.credit ? `<small>${fmt(b.credit)} overpayment · review required</small>` : ""}</div><div class="button-row"><button class="button" data-payment-batch="${esc(b.id)}">View breakdown</button>${channel === "cash" && b.outstanding && !b.processing ? `<button class="button primary" data-payment-pay="${esc(b.id)}">Pay now</button>` : ""}</div></div></article>`,
      )
      .join("");
    return `<section class="settlement-intro"><div><h2>${channel === "cash" ? "Cash settlements" : "Online settlements"}</h2><p>${channel === "cash" ? "Keep the consultation collections. Pay the ₹20 platform fee for each paid appointment." : "The ₹20 platform fee is deducted before the net amount is transferred to your hospital."}</p></div>${channel === "online" ? '<div class="schedule-label">' + icon("clock") + "<span>Daily settlement window<strong>11:00–11:30 PM IST</strong></span></div>" : ""}</section><div class="filters settlement-filters"><label class="search">${icon("search")}<span class="sr-only">Search settlements</span><input type="search" id="settlementSearch" value="${esc(query)}" placeholder="Settlement or appointment ID"></label><label><span class="sr-only">Settlement status</span><select id="settlementStatus"><option value="all">All statuses</option>${Object.entries(
      labels,
    )
      .map(
        ([key, label]) =>
          `<option value="${key}" ${filter === key ? "selected" : ""}>${label}</option>`,
      )
      .join(
        "",
      )}</select></label><button class="button" data-payment-export="${channel}">Export history</button></div><div id="settlementList">${cards || empty("No matching settlements", selected.length ? "Try another search or settlement status." : "Collections will appear here after a successful patient payment.")}<div class="table-footer"><span>${matched.length} settlements · Original collection date</span><div class="pager"><button aria-label="Previous settlement page" data-payment-page="-1" ${page === 1 ? "disabled" : ""}>‹</button><span>Page ${page} of ${pages}</span><button aria-label="Next settlement page" data-payment-page="1" ${page === pages ? "disabled" : ""}>›</button></div></div></div>`;
  }
  function appointments(b) {
    return `<section class="card pad"><div class="subheading"><h2>${b.count} paid appointments</h2><span class="muted">Collected ${dateLabel(b.collectionDate, true)}</span></div><p class="section-intro">One platform fee per paid appointment. Failed attempts and voided receipts are excluded.</p><div class="settlement-table-wrap"><table class="settlement-table"><thead><tr><th>Appointment & patient</th><th>Payment reference</th><th>Collection time</th><th>Collected</th><th>Platform fee</th></tr></thead><tbody>${b.receipts.map((p) => `<tr><td><button class="text-button" data-payment-visit="${esc(p.appointmentId)}">${esc(p.appointmentReference)}</button><small>${esc(p.patient)}</small></td><td>${esc(p.reference)}</td><td>${timestamp(p.at)}</td><td>${fmt(p.amount)}</td><td>${fmt(p.fee)}</td></tr>`).join("")}</tbody></table></div></section>`;
  }
  function history(b) {
    return `<section class="card pad settlement-history"><div class="subheading"><h2>${b.channel === "cash" ? "Cash payment history" : "Online transfer history"}</h2><button class="text-button" data-payment-export-id="${esc(b.id)}">Export history</button></div><p class="section-intro">Original collection date: ${dateLabel(b.collectionDate, true)}. Later payments stay linked to this settlement.</p>${b.events.length ? b.events.map((e) => `<article class="settlement-event"><div><strong>${fmt(e.amount)}</strong>${stateBadge(e.status)}<small>Initiated: ${timestamp(e.initiatedAt)}</small>${e.confirmedAt ? `<small>${e.status === "completed" ? "Confirmed" : "Failed"}: ${timestamp(e.confirmedAt)}</small>` : "<small>Awaiting confirmation · balance unchanged</small>"}</div><div><span class="settlement-reference">${esc(e.reference || "Transaction reference pending")}</span><small>${esc(e.id)}</small><small>${esc(e.source)}</small></div></article>`).join("") : empty("No settlement transactions yet", b.channel === "cash" ? "Use Pay now to preview a full or partial fee payment." : "The platform will initiate transfers in the daily settlement window.")}</section>`;
  }
  function simulation(b) {
    const processing = b.events.filter((e) => e.status === "processing");
    return `<details class="settlement-simulator"><summary>Local preview controls</summary><p>No bank transfer is made. These controls simulate backend updates for reviewing this interface.</p>${processing.length ? processing.map((e) => `<div class="simulation-row"><span>${fmt(e.amount)} processing</span><div class="button-row"><button class="button" data-payment-outcome="completed" data-payment-event="${esc(e.id)}">Simulate verified success</button><button class="button" data-payment-outcome="failed" data-payment-event="${esc(e.id)}">Simulate failure</button></div></div>`).join("") : b.channel === "online" && b.outstanding ? `<form id="onlineTransferPreview"><label class="field">Transfer amount (₹)<input name="amount" type="number" step="0.01" min="0.01" max="${b.outstanding / 100}" value="${b.outstanding / 100}" required></label><button class="button" type="submit">Simulate transfer starting</button><div class="error-text" role="alert"></div></form>` : "<p>No transaction is processing.</p>"}</details>`;
  }
  function detail(b) {
    const cash = b.channel === "cash",
      section = S.settlementSection;
    const title =
      section === "appointments"
        ? "Settlement appointments"
        : cash
          ? "Cash settlement"
          : "Online settlement";
    const top = heading(
      "",
      title,
      `${esc(b.id)} · Collected ${dateLabel(b.collectionDate, true)}`,
      stateBadge(b.status),
    );
    if (section === "appointments") return top + appointments(b);
    return (
      top +
      `<p class="settlement-preview-note">${icon("info")}Local payment preview · No money moves from this workspace.</p><div class="settlement-detail-grid"><section class="card pad"><h2>Collection breakdown</h2><div class="breakdown"><div><span>Total ${cash ? "cash" : "online"} appointments</span><button class="text-button" data-payment-batch="${esc(b.id)}" data-payment-section="appointments">${b.count} · View appointments</button></div><div><span>Total ${cash ? "cash" : "online"} collected</span><strong>${fmt(b.gross)}</strong></div><div><span>Platform fee per appointment</span><strong>₹20</strong></div><div><span>Total platform fee (${b.count} × ₹20)</span><strong>${fmt(b.fee)}</strong></div><div class="total"><span>${cash ? "Hospital net amount" : "Net payable to hospital"}</span><strong>${fmt(b.net)}</strong></div></div><p class="definition">${cash ? "Your hospital retains the net amount and pays the platform fees to Project Health." : "Project Health deducts the platform fees automatically. Transfers are processed daily between 11:00 PM and 11:30 PM IST."}</p></section><section class="card pad payable-card"><span class="eyebrow">${cash ? "HOSPITAL → PROJECT HEALTH" : "PROJECT HEALTH → HOSPITAL"}</span><h2>${cash ? "Fee payment status" : "Transfer status"}</h2><div class="breakdown"><div><span>${cash ? "Total payable" : "Total payable to hospital"}</span><strong>${fmt(b.payable)}</strong></div><div><span>${cash ? "Amount paid" : "Amount settled"}</span><strong>${fmt(b.paid)}</strong></div>${b.outstanding ? `<div class="total outstanding"><span>${cash ? "Awaiting payment" : "Awaiting settlement"}</span><strong>${fmt(b.outstanding)}</strong></div>` : '<div class="settlement-complete">' + icon("check") + "Fully settled</div>"}</div>${b.processing ? `<p class="processing-note">${fmt(b.processing)} is processing. It stays outstanding until confirmation.</p>` : ""}${b.credit ? notice(`${fmt(b.credit)} was paid above the revised payable amount. Contact support to reconcile this credit; it is not an automatic refund.`, "error") : ""}${cash && b.outstanding && !b.processing ? `<button class="button primary pay-now" data-payment-pay="${esc(b.id)}">Pay now</button><small class="muted">Full and partial payments supported</small>` : ""}${cash && b.processing ? `<button class="button" data-payment-resume="${esc(b.id)}">View payment QR</button>` : ""}${!cash && b.outstanding ? '<p class="definition">Automatic settlement. No QR code or manual payment is needed. The balance remains visible until transfer confirmation.</p>' : ""}</section></div>${history(b)}${simulation(b)}`
    );
  }
  function view() {
    const all = batches();
    if (S.settlementId) {
      const b = all.find((b) => b.id === S.settlementId);
      if (b) return detail(b);
      return heading(
        "",
        "Settlement unavailable",
        "The record may have changed. Use the back arrow to return.",
      );
    }
    const tab = S.paymentTab;
    return (
      heading(
        "",
        "Payments & settlements",
        "Track collections, pay cash platform fees and follow online transfers.",
      ) +
      rangeForm("payments") +
      `<p class="report-caption">${rangeLabel("payments")} · Collection dates in IST</p>` +
      stats(all) +
      `<div class="payment-rules"><span>${icon("info")}₹20 platform fee per paid appointment · Cash and online</span><span>Cash fees payable to Project Health: <strong>${fmt(
        sum(
          all.filter((b) => b.channel === "cash"),
          "outstanding",
        ),
      )}</strong> <small>All dates</small></span></div><div class="tabs payment-tabs" aria-label="Payment sections">${[
        ["collections", "Collection history"],
        ["cash", "Cash settlements"],
        ["settlements", "Online settlements"],
      ]
        .map(
          ([key, label]) =>
            `<button class="tab ${key === tab ? "active" : ""}" data-payment-tab="${key}" aria-pressed="${key === tab}">${label}</button>`,
        )
        .join(
          "",
        )}</div>${tab === "collections" ? collectionMarkup() : list(all, tab === "cash" ? "cash" : "online")}<p class="definition">Local preview only. Totals, QR payment verification and daily transfers must be supplied by the shared backend in production. Processing and failed attempts never reduce the outstanding balance.</p>`
    );
  }
  function dialogFrame(title, body) {
    dialog.innerHTML = `<div class="dialog-header"><div class="heading-with-back"><button class="icon-button back-button" type="button" data-payment-close aria-label="Back to settlement" title="Back to settlement">${icon("back")}</button><div><span class="eyebrow">LOCAL PAYMENT PREVIEW</span><h2 id="settlementPaymentTitle">${title}</h2></div></div></div><div class="dialog-content">${body}<div id="paymentPreviewError" class="error-text" role="alert"></div></div><div class="dialog-actions"><button class="button" data-payment-close>Done</button></div>`;
    if (!dialog.open) dialog.showModal();
  }
  function requestPayment(id) {
    const b = batches().find((b) => b.id === id);
    if (!b || b.channel !== "cash" || !b.outstanding) return;
    if (b.processing) {
      showQR(b);
      return;
    }
    active = { id, key: crypto.randomUUID() };
    dialogFrame(
      "Pay platform fees",
      `<p class="section-intro">Collected ${dateLabel(b.collectionDate, true)}<br>${esc(b.id)}</p><div class="payment-due"><span>Awaiting payment</span><strong>${fmt(b.outstanding)}</strong></div><form id="cashSettlementPayment"><label class="field">Amount to pay (₹)<input name="amount" type="number" min="0.01" max="${b.outstanding / 100}" step="0.01" value="${b.outstanding / 100}" required autofocus><small>Pay the full balance or a smaller amount now.</small></label><p class="definition">The next step generates a demonstration QR. It cannot accept real payments.</p><button class="button primary" type="submit">Generate QR preview</button></form>`,
    );
  }
  function showQR(b, event) {
    event ||= b.events.find((e) => e.status === "processing");
    if (!event) return;
    active = { id: b.id, eventId: event.id };
    const qr = qrcode(0, "M");
    qr.addData(
      `PROJECT HEALTH DEMO ONLY\n${event.id}\nINR ${(event.amount / 100).toFixed(2)}\nNo payment will be made.`,
    );
    qr.make();
    dialogFrame(
      "Payment QR preview",
      `<p class="section-intro">${esc(b.id)}<br>Amount: <strong>${fmt(event.amount)}</strong></p><div class="payment-qr" role="img" aria-label="Demonstration QR code. Does not accept payment.">${qr.createSvgTag({ cellSize: 5, margin: 20, scalable: true })}</div><p class="qr-caption">DEMO ONLY · DOES NOT ACCEPT PAYMENT</p><p class="definition">Awaiting verified confirmation. Opening or scanning this QR does not mark the amount as paid.</p><details class="settlement-simulator" open><summary>Local preview controls</summary><div class="button-row"><button class="button primary" data-payment-outcome="completed" data-payment-event="${esc(event.id)}">Simulate verified success</button><button class="button" data-payment-outcome="failed" data-payment-event="${esc(event.id)}">Simulate failure</button></div></details>`,
    );
  }
  function exportHistory(rows) {
    csv("hospital-settlement-history.csv", [
      [
        "Settlement ID",
        "Channel",
        "Original collection date IST",
        "Appointment count",
        "Appointment references",
        "Total collected INR",
        "Platform fee INR",
        "Total payable INR",
        "Total paid or settled INR",
        "Outstanding INR",
        "Settlement status",
        "Event ID",
        "Event amount INR",
        "Event status",
        "Initiated at ISO",
        "Confirmed at ISO",
        "Transaction reference",
      ],
      ...rows.flatMap((b) =>
        (b.events.length ? b.events : [null]).map((e) => [
          b.id,
          b.channel,
          b.collectionDate,
          b.count,
          b.receipts.map((r) => r.appointmentReference).join("; "),
          b.gross / 100,
          b.fee / 100,
          b.payable / 100,
          b.paid / 100,
          b.outstanding / 100,
          labels[b.status],
          e?.id || "",
          e ? e.amount / 100 : "",
          e ? labels[e.status] : "",
          e?.initiatedAt || "",
          e?.confirmedAt || "",
          e?.reference || "",
        ]),
      ),
    ]);
  }
  document.addEventListener("click", async (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    try {
      if (button.dataset.paymentOpen) {
        filter = "all";
        query = "";
        page = 1;
        go(button.dataset.paymentOpen);
      }
      if (button.dataset.paymentBatch) {
        const b = batches().find((b) => b.id === button.dataset.paymentBatch);
        if (b)
          go(
            b.channel === "cash" ? "cash" : "settlements",
            b.id,
            button.dataset.paymentSection || "summary",
          );
      }
      if (button.dataset.paymentPay) requestPayment(button.dataset.paymentPay);
      if (button.dataset.paymentResume) {
        const b = batches().find((b) => b.id === button.dataset.paymentResume);
        if (b) showQR(b);
      }
      if (button.hasAttribute("data-payment-close")) dialog.close();
      if (button.dataset.paymentVisit)
        openAppointment(button.dataset.paymentVisit, "payments");
      if (button.dataset.paymentPage) {
        page += Number(button.dataset.paymentPage);
        render();
      }
      if (button.dataset.paymentExport)
        exportHistory(
          batches().filter(
            (b) =>
              b.channel === button.dataset.paymentExport &&
              inRange(b.collectionDate, "payments") &&
              (filter === "all" || filter === b.status) &&
              (!query ||
                [
                  b.id,
                  b.collectionDate,
                  ...b.receipts.map((r) => r.appointmentReference),
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.trim().toLowerCase())),
          ),
        );
      if (button.dataset.paymentExportId)
        exportHistory(
          batches().filter((b) => b.id === button.dataset.paymentExportId),
        );
      if (button.dataset.paymentOutcome) {
        if (busy) return;
        busy = true;
        button.disabled = true;
        try {
          const event = await api.resolveSettlementPreview(
            button.dataset.paymentEvent,
            button.dataset.paymentOutcome,
          );
          await refresh();
          if (dialog.open) {
            const b = batches().find((b) => b.id === event.settlementId);
            dialogFrame(
              event.status === "completed"
                ? "Payment confirmed in preview"
                : "Payment failed in preview",
              `<div class="payment-result">${stateBadge(event.status)}<h3>${fmt(event.amount)}</h3><p>${event.status === "completed" ? "The verified amount was added to this settlement." : "No money has been marked as received. The balance remains due."}</p><p>Outstanding balance: <strong>${fmt(b.outstanding)}</strong></p><small>${esc(event.reference || "")}<br>${timestamp(event.confirmedAt)}</small></div>`,
            );
          }
          toast(
            event.status === "completed"
              ? "Local confirmation applied once."
              : "Preview failed. Outstanding amount unchanged.",
          );
        } finally {
          busy = false;
          button.disabled = false;
        }
      }
    } catch (error) {
      if (dialog.open)
        dialog.querySelector("#paymentPreviewError").textContent =
          error.message;
      else toast(error.message);
    }
  });
  document.addEventListener("submit", async (e) => {
    const form = e.target;
    if (!["cashSettlementPayment", "onlineTransferPreview"].includes(form.id))
      return;
    e.preventDefault();
    if (busy) return;
    const button = form.querySelector("[type=submit]"),
      error =
        form.querySelector("[role=alert]") ||
        dialog.querySelector("#paymentPreviewError");
    busy = true;
    button.disabled = true;
    error.textContent = "";
    try {
      const cash = form.id === "cashSettlementPayment",
        b = cash ? batches().find((b) => b.id === active.id) : current();
      const event = await api.beginSettlementPreview(
        b.id,
        new FormData(form).get("amount"),
        cash ? active.key : crypto.randomUUID(),
      );
      await refresh();
      if (cash)
        showQR(
          batches().find((row) => row.id === b.id),
          event,
        );
      else toast("Transfer simulation started. Awaiting confirmation.");
    } catch (err) {
      error.textContent = err.message;
    } finally {
      busy = false;
      button.disabled = false;
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "settlementSearch") return;
    query = e.target.value;
    page = 1;
    const start = e.target.selectionStart;
    render();
    const input = document.querySelector("#settlementSearch");
    input.focus();
    input.setSelectionRange(start, start);
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "settlementStatus") {
      filter = e.target.value;
      page = 1;
      render();
    }
  });
  window.addEventListener("storage", async (event) => {
    if (
      event.key !== api.workspaceKey() ||
      !api.operator().id ||
      !document.querySelector("#staffAccess").hidden
    )
      return;
    if (document.querySelector("form[data-dirty=true]")) return;
    try {
      api.syncWorkspace();
      await refresh();
      if (dialog.open && active?.eventId) {
        const b = batches().find((b) => b.id === active.id);
        const pending = b?.events.find(
          (e) => e.id === active.eventId && e.status === "processing",
        );
        if (pending) showQR(b, pending);
        else {
          dialog.close();
          toast("Settlement status updated from another tab.");
        }
      }
    } catch (error) {
      toast(error.message);
    }
  });
  return {
    view,
    snapshot: () => ({ filter, query, page }),
    restore(v) {
      if (v) {
        filter = v.filter;
        query = v.query;
        page = v.page;
      }
    },
    reset() {
      filter = "all";
      query = "";
      page = 1;
      active = null;
      dialog.close();
    },
    openLegacy(id) {
      const b = batches().find(
        (b) => b.id === id || b.events.some((e) => e.legacyId === id),
      );
      if (b) go(b.channel === "cash" ? "cash" : "settlements", b.id);
    },
  };
};
