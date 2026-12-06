/* Reception screens share the same visit dialog and local appointment records. */
window.createReceptionViews = function (ctx) {
  const {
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
  } = ctx;
  let documentFilter = "expected";
  let documentQuery = "";
  const uploadIssues = new Map();

  function appointments() {
    const day = S.data.appointments.filter((a) => a.date === api.DAY);
    const stats = [
      ["all", "Booked today", "calendar", day.length],
      [
        "not-arrived",
        "Expected",
        "clock",
        day.filter((a) => a.visit === "not-arrived").length,
      ],
      [
        "arrived",
        "Checked in",
        "users",
        day.filter((a) => a.visit === "arrived").length,
      ],
      [
        "completed",
        "Completed",
        "check",
        day.filter((a) => a.visit === "completed").length,
      ],
    ];
    const tiles = stats
      .map(
        ([key, label, symbol, count]) =>
          `<button class="day-stat stat-${key}" data-metric="${key}" aria-pressed="${S.tab === "today" && S.date === api.DAY && S.status === key}">
         <span class="stat-icon">${icon(symbol)}</span>
         <span><small>${label}</small><strong>${count}</strong></span>
       </button>`,
      )
      .join("");
    const tabs = [
      ["today", "Day view"],
      ["upcoming", "Upcoming"],
      ["all", "All dates"],
    ]
      .map(
        ([key, label]) =>
          `<button class="tab ${S.tab === key ? "active" : ""}" data-tab="${key}" aria-pressed="${S.tab === key}">${label}</button>`,
      )
      .join("");
    return (
      heading("", "Appointments", "", datePill()) +
      `<div class="day-stats" aria-label="Today's bookings">${tiles}</div>
       <section class="card appointment-board" aria-label="Appointment list">
         <div class="board-header"><h2>Booking list</h2><div class="tabs">${tabs}</div></div>
         <div class="toolbar"><div class="filters">
           <label class="search">${icon("search")}<span class="sr-only">Search bookings</span>
             <input id="appointmentSearch" type="search" placeholder="Patient name or booking ID" value="${esc(S.search)}"></label>
           <label><span class="sr-only">Doctor</span><select id="doctorFilter">${providerOptions(S.doctor)}</select></label>
           <label><span class="sr-only">Visit status</span><select id="statusFilter">${[
             ["all", "All visit statuses"],
             ["not-arrived", "Expected"],
             ["arrived", "Checked in"],
             ["completed", "Completed"],
           ]
             .map(
               ([key, label]) =>
                 `<option value="${key}" ${key === S.status ? "selected" : ""}>${label}</option>`,
             )
             .join("")}</select></label>
           ${S.tab === "today" ? `<label><span class="sr-only">Appointment date</span><input type="date" id="appointmentDate" value="${S.date}" required></label>` : ""}
         </div></div>
         <section id="appointmentResults" aria-label="Matching appointments" aria-live="polite">${appointmentResults()}</section>
       </section>`
    );
  }

  function documentsFor(tab) {
    return S.data.appointments.filter((a) => {
      const active = a.documents.filter((file) => !file.withdrawn);
      if (tab === "expected")
        return (a.expectedDocuments || []).some(
          (category) => !active.some((d) => d.category === category),
        );
      if (tab === "attention") return uploadIssues.has(a.id);
      if (tab === "saved") return active.length > 0;
      return true;
    });
  }

  function documentRows() {
    const query = documentQuery.trim().toLowerCase();
    const rows = documentsFor(documentFilter).filter((a) =>
      [a.patient, a.reference, doctor(a.doctorId).name]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
    return (
      rows
        .map((a) => {
          const active = a.documents.filter((d) => !d.withdrawn);
          const expected = (a.expectedDocuments || []).filter(
            (c) => !active.some((d) => d.category === c),
          );
          return `<article class="work-row"><span class="doc-icon">${icon("file")}</span>
        <div><strong>${esc(a.patient)}</strong><small>${esc(a.reference)} · ${dateLabel(a.date)} · ${esc(doctor(a.doctorId).name)}</small>
        <small>${uploadIssues.has(a.id) ? esc(uploadIssues.get(a.id)) : expected.length ? "Expected: " + expected.map(esc).join(", ") : active.length ? active.length + " saved locally" : "No document requested"}</small></div>
        <button class="row-action" data-open="${esc(a.id)}" data-open-tab="documents">Visit documents</button></article>`;
        })
        .join("") ||
      empty(
        query
          ? "No matching visits"
          : documentFilter === "expected"
            ? "No uploads due"
            : "No documents saved yet",
        query
          ? "Try another patient name or booking ID."
          : "Open All visits to find a booking and attach a file.",
      )
    );
  }

  function documents() {
    const tabs = [
      ["expected", "To upload"],
      ...(uploadIssues.size ? [["attention", "Needs attention"]] : []),
      ["saved", "Saved locally"],
      ["all", "All visits"],
    ];
    return (
      heading(
        "",
        "Visit documents",
        "Find a visit to attach a prescription, report or bill.",
      ) +
      `<section class="card appointment-board"><div class="board-header"><h2>Document list</h2>
       <div class="tabs">${tabs.map(([key, label]) => `<button class="tab ${key === documentFilter ? "active" : ""}" aria-pressed="${key === documentFilter}" data-doc-filter="${key}">${label}</button>`).join("")}</div></div>
       <div class="toolbar"><label class="search">${icon("search")}<span class="sr-only">Search visit documents</span><input id="documentSearch" type="search" value="${esc(documentQuery)}" placeholder="Patient name or booking ID"></label></div>
       <div id="documentResults" aria-live="polite">${documentRows()}</div></section>`
    );
  }

  return {
    navigationState: () => ({ documentFilter, documentQuery }),
    restoreNavigation(state) {
      documentFilter = state.documentFilter;
      documentQuery = state.documentQuery;
    },
    appointments,
    documents,
    documentRows,
    uploadFailed(id, message) {
      uploadIssues.set(id, message);
    },
    uploadSaved(id) {
      uploadIssues.delete(id);
    },
    filterDocuments(value) {
      documentFilter = value;
    },
    searchDocuments(value) {
      documentQuery = value;
    },
    reset() {
      uploadIssues.clear();
      documentFilter = "expected";
      documentQuery = "";
    },
  };
};
