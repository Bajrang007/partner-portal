/* Doctor profiles, reviewed schedule changes and reception availability follow-up. */
window.createDoctorWorkspace = function (ctx) {
  const { api, S, esc, icon, dateLabel, timeLabel, money, refresh, toast } =
    ctx;
  const modal = document.createElement("dialog");
  modal.id = "doctorWorkspace";
  modal.className = "action-dialog doctor-workspace";
  modal.setAttribute("aria-labelledby", "doctorWorkspaceTitle");
  document.body.append(modal);
  const $ = (s) => modal.querySelector(s);
  let route = null,
    stack = [],
    dirty = false,
    busy = false,
    draft = {},
    rawPhoto = null,
    crop = 50;
  const doctor = (id) => S.data.providers.find((d) => d.id === id),
    session = (id) => S.data.sessions.find((s) => s.id === id);
  const admin = () => api.operator().role === "Hospital administrator";
  const initials = (n) =>
    n
      .split(" ")
      .filter((w) => !/^dr\.?$/i.test(w))
      .map((w) => w[0])
      .slice(0, 2)
      .join("");
  const avatar = (d, large = false) =>
    `<span class="doctor-avatar ${large ? "large" : ""}">${d.photo && /^data:image\/(png|jpeg);base64,/.test(d.photo) ? `<img src="${esc(d.photo)}" alt="" />` : esc(initials(d.name))}</span>`;
  const link = (d) =>
    `<button class="doctor-profile-link" data-doctor-profile="${esc(d.id)}" aria-label="View profile of ${esc(d.name)}">${avatar(d)}<span><strong>${esc(d.name)}</strong><small>${esc(d.specialization || d.department || "Profile draft")}</small></span></button>`;
  const dateTime = (v) =>
    new Date(v).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) + " IST";
  const field = (label, name, value = "", type = "text", required = true) =>
    `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value ?? "")}" ${required ? "required" : ""} maxlength="150"></label>`;
  function shell(title, content, actions = "") {
    modal.innerHTML = `<div class="dialog-header"><div class="heading-with-back"><button type="button" class="icon-button back-button" data-doctor-back aria-label="Back to previous screen" title="Back">${icon("back")}</button><div><span class="eyebrow">DOCTOR & SCHEDULE</span><h2 id="doctorWorkspaceTitle">${title}</h2></div></div><button type="button" class="icon-button" data-doctor-close aria-label="Close">${icon("close")}</button></div><div class="dialog-content">${content}<div class="error-text" id="doctorError" role="alert"></div></div>${actions ? `<div class="dialog-actions">${actions}</div>` : ""}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    dirty = false;
  }
  function show(mode, id, options = {}, push = true) {
    if (push && route) stack.push(route);
    route = { mode, id, options };
    render();
  }
  function close() {
    modal.close();
    route = null;
    stack = [];
    dirty = false;
    rawPhoto = null;
  }
  const discard = document.createElement("dialog");
  discard.className = "action-dialog";
  discard.setAttribute("aria-label", "Discard unsaved changes?");
  discard.innerHTML =
    '<div class="dialog-content"><h2>Discard unsaved changes?</h2><p>Your saved doctor and booking records will stay unchanged.</p></div><div class="dialog-actions"><button class="button" data-stay>Keep editing</button><button class="button primary" data-discard>Discard changes</button></div>';
  document.body.append(discard);
  let continuation = null;
  function guarded(next) {
    if (busy) return;
    if (!dirty) {
      next();
      return;
    }
    continuation = next;
    discard.showModal();
  }
  discard.querySelector("[data-stay]").onclick = () => discard.close();
  discard.querySelector("[data-discard]").onclick = () => {
    discard.close();
    dirty = false;
    continuation?.();
  };
  modal.addEventListener("cancel", (e) => {
    e.preventDefault();
    guarded(close);
  });
  modal.addEventListener("input", () => (dirty = true));
  modal.addEventListener("change", () => (dirty = true));
  window.addEventListener("beforeunload", (e) => {
    if (modal.open && dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  function capture() {
    const f = $("#doctorProfileForm");
    if (!f) return;
    draft = {
      ...draft,
      ...Object.fromEntries(new FormData(f)),
      qualifications: [...f.querySelectorAll(".qualification-row")].map(
        (row) => ({
          degree: row.querySelector("[name=degree]").value,
          college: row.querySelector("[name=college]").value,
        }),
      ),
    };
  }
  function editor(id) {
    const photo = rawPhoto || draft.photo;
    shell(
      id ? "Edit doctor profile" : "Add doctor",
      `<p class="section-intro">Keep the details patients and reception need in one place. No doctor login is created.</p><form id="doctorProfileForm"><div class="profile-photo-editor"><div class="photo-crop-preview">${photo ? `<img src="${esc(photo)}" alt="Doctor photo preview" style="object-position:50% ${crop}%">` : "<span>" + esc(initials(draft.name || "Doctor")) + "</span>"}</div><div><label class="field">Profile photo<input id="doctorPhotoFile" type="file" accept="image/jpeg,image/png"><small>JPG or PNG, up to 2 MB. Optional; initials appear when absent.</small></label>${photo ? '<button type="button" class="text-button" data-photo-remove>Remove photo</button>' : ""}${rawPhoto ? `<label class="field">Adjust crop<input id="doctorPhotoCrop" type="range" min="0" max="100" value="${crop}"><small>Move the photo up or down to centre the face.</small></label>` : ""}</div></div><div class="form-grid">${field("Full name", "name", draft.name)}${field("Specialization", "specialization", draft.specialization)}${field("Hospital department", "department", draft.department)}${field("Consultation fee (₹)", "fee", draft.fee, "number")} ${field("Medical registration number", "registrationNumber", draft.registrationNumber)}${field("Registration council / body", "registrationCouncil", draft.registrationCouncil)}</div><div class="subheading"><h3>Qualifications & colleges</h3><button type="button" class="text-button" data-qualification-add>Add qualification</button></div><div id="doctorQualifications">${(draft.qualifications?.length ? draft.qualifications : [{ degree: "", college: "" }]).map((q, i) => `<div class="qualification-row">${field("Qualification", "degree", q.degree)}${field("College / institution", "college", q.college)}<button type="button" class="icon-button" data-qualification-remove="${i}" aria-label="Remove qualification ${i + 1}">${icon("close")}</button></div>`).join("")}</div><p class="definition">Registration details are supplied by the hospital and are not verified in this preview. Fee changes apply to new bookings; existing bookings retain their agreed price.</p></form>`,
      `${!id || doctor(id)?.profileStatus === "draft" ? '<button class="button" type="button" name="saveDraft">Save draft</button>' : ""}<button class="button primary" type="submit" form="doctorProfileForm">Save doctor</button>`,
    );
  }
  function profile(id) {
    const d = doctor(id);
    if (!d) return close();
    shell(
      "Doctor profile",
      `<div class="doctor-profile-hero">${avatar(d, true)}<div><h3>${esc(d.name)}</h3><p>${esc(d.specialization || d.department || "Specialization not added")}</p><span class="badge ${d.active ? "online" : "paused"}">${d.profileStatus === "draft" ? "Draft" : d.active ? "Active at this hospital" : "Affiliation paused"}</span></div></div><dl class="detail-grid two-detail"><div><dt>Department</dt><dd>${esc(d.department || "Not added")}</dd></div><div><dt>Consultation fee</dt><dd>${d.fee == null ? "Not set" : money(d.fee)}</dd></div><div><dt>Medical registration number</dt><dd>${esc(d.registrationNumber || "Not added")}</dd></div><div><dt>Registration council / body</dt><dd>${esc(d.registrationCouncil || "Not added")}</dd></div></dl><p class="definition">Registration verification: not verified in this local preview.</p><div class="subheading"><h3>Qualifications & colleges</h3></div>${d.qualifications?.length ? d.qualifications.map((q) => `<div class="doctor-education"><strong>${esc(q.degree)}</strong><span>${esc(q.college)}</span></div>`).join("") : '<p class="muted">Education details have not been added.</p>'}<div class="subheading"><h3>Hospital</h3></div><p>${esc(S.data.facility.name)} · ${esc(S.data.facility.branch)}</p>`,
      admin()
        ? `<button class="button primary" data-doctor-edit="${esc(id)}">Edit profile</button>`
        : "",
    );
  }
  function editSession(id) {
    const s = id ? session(id) : null;
    if (!api.allowed("schedule")) return;
    const count = s ? api.booked(S.data, id) : 0,
      active = s
        ? S.data.appointments.filter(
            (a) =>
              a.sessionId === id &&
              !["completed", "cancelled", "no-show"].includes(a.visit),
          ).length
        : 0;
    if (s?.changeRequest?.status === "pending") {
      show("review", id, {}, false);
      return;
    }
    if (s && (s.date < api.DAY || s.replacementId || (count && !active))) {
      shell(
        "Session history",
        `<p class="section-intro">${esc(doctor(s.doctorId).name)} · ${dateLabel(s.date, true)} · ${timeLabel(s.start)}–${timeLabel(s.end)}</p><p>Historical, replaced and fully completed sessions retain their original date and times.</p>`,
      );
      return;
    }
    shell(
      s ? "Edit session" : "Add session",
      `<p class="section-intro">${count ? `${count} appointments use this session. Date and time changes will be reviewed before any booking moves. ${count - active} completed or closed bookings stay unchanged.` : "Set the places available to platform patients."}</p>${s?.changeRequest?.status === "pending" ? '<p class="alert">A change request is already pending. Review it before editing again.</p>' : ""}<form id="doctorSessionForm"><div class="form-grid"><label class="field span-2">Doctor<select name="doctorId" ${count ? "disabled" : ""}>${S.data.providers
        .filter((d) => d.active)
        .map(
          (d) =>
            `<option value="${d.id}" ${d.id === s?.doctorId ? "selected" : ""}>${esc(d.name)}</option>`,
        )
        .join(
          "",
        )}</select></label>${field("Date", "date", s?.date || api.DAY, "date")}${field("Platform booking limit", "capacity", s?.capacity || 8, "number")}${field("Start time", "start", s?.start || "09:00", "time")}${field("End time", "end", s?.end || "13:00", "time")}</div>${count ? '<label class="field">Reason for date or time change<textarea name="reason" maxlength="600" placeholder="Explain the change for affected patients"></textarea></label>' : ""}<p class="definition">Booked time changes require administrator review and recorded patient agreement. No patient is notified from this local preview.</p></form>`,
      `<button class="button primary" type="submit" form="doctorSessionForm">${count ? "Review / save changes" : "Save session"}</button>`,
    );
  }
  function review(id) {
    const s = session(id),
      r = s?.changeRequest;
    if (!r) return close();
    const accepted = r.patients.filter((p) => p.state === "accepted").length;
    shell(
      "Review session change",
      `<div class="change-comparison"><div><small>Original session</small><strong>${dateLabel(s.date, true)}</strong><span>${timeLabel(s.start)}–${timeLabel(s.end)}</span></div><div><small>Proposed session</small><strong>${dateLabel(r.proposed.date, true)}</strong><span>${timeLabel(r.proposed.start)}–${timeLabel(r.proposed.end)}</span></div></div><p class="section-intro">${esc(r.reason)}<br><strong>${accepted} of ${r.patients.length} patients agreed · ${esc(r.status)}</strong></p><p class="definition">Original appointments stay unchanged until every affected patient agrees. Applying creates a replacement session and preserves the original schedule. Arrival resets to Expected when a visit moves to another date. Payments remain unchanged.</p>${r.patients
        .map((p) => {
          const a = S.data.appointments.find((a) => a.id === p.appointmentId);
          return `<article class="doctor-patient-row"><div><strong>${esc(a.patient)}</strong><small>${esc(a.reference)} · ${esc(p.state)}${p.state === "accepted" ? " · " + timeLabel(p.time) : ""}</small>${p.notes.at(-1) ? `<small>${esc(p.notes.at(-1).text)}</small>` : ""}</div>${r.status === "pending" && admin() ? `<button class="button small" data-session-response="${a.id}">Record response</button>` : ""}</article>`;
        })
        .join("")}`,
      r.status === "pending" && admin()
        ? `<button class="button" data-session-withdraw="${id}">Withdraw request</button><button class="button primary" data-session-apply="${id}" ${accepted !== r.patients.length ? "disabled" : ""}>Apply agreed changes</button>`
        : "",
    );
  }
  function response(id, appointmentId) {
    const s = session(id),
      p = s.changeRequest.patients.find(
        (p) => p.appointmentId === appointmentId,
      ),
      a = S.data.appointments.find((a) => a.id === appointmentId);
    shell(
      "Record patient response",
      `<p class="section-intro">${esc(a.patient)} · ${esc(a.reference)}</p><form id="sessionResponseForm"><label class="field">Response<select name="state"><option value="contacted">Contacted; awaiting decision</option><option value="accepted">Patient agreed to the new time</option><option value="declined">Patient declined</option><option value="cancellation-requested">Patient requested cancellation</option></select></label>${field("Proposed appointment time", "time", p.time, "time")}<label class="field">Contact / agreement note<textarea name="note" required maxlength="600" placeholder="Who was contacted and what did they agree?"></textarea></label><label class="check-field" id="patientAgreement" hidden><input type="checkbox" name="agreed"><span>I confirm the patient agreed to the displayed new date and time.</span></label><p class="definition">Proposed: ${dateLabel(s.changeRequest.proposed.date, true)}, ${timeLabel(s.changeRequest.proposed.start)}–${timeLabel(s.changeRequest.proposed.end)}. A cancellation request does not cancel or refund the booking.</p></form>`,
      '<button class="button primary" form="sessionResponseForm" type="submit">Save response</button>',
    );
  }
  function availability(id) {
    const s = session(id);
    shell(
      "Update doctor availability",
      `<p class="section-intro">${esc(doctor(s.doctorId).name)} · ${dateLabel(s.date, true)}<br>${timeLabel(s.start)}–${timeLabel(s.end)}</p><form id="doctorAvailabilityForm"><label class="field">What has changed?<select name="kind"><option value="delay">Doctor is delayed</option><option value="absent">Cannot attend this session</option><option value="leave">Away for several days</option><option value="available">Doctor is available again</option></select></label><div id="delayFields">${field("Expected arrival time (leave blank if unknown)", "eta", "", "time", false)}</div><div id="leaveFields" class="form-grid" hidden>${field("Away from", "from", s.date, "date", false)}${field("Away until", "to", s.date, "date", false)}</div><label class="field">Reason / update note<textarea name="reason" maxlength="600" required placeholder="A short operational note; avoid private medical details"></textarea></label><div id="availabilityImpact" class="availability-impact"></div><label class="check-field"><input name="reviewed" type="checkbox" required><span>I reviewed the affected sessions and bookings.</span></label><p class="definition">Absence pauses new bookings. Existing appointments and payments stay unchanged. Available again clears the absence label; bookings remain paused until an administrator reopens them. Patient notifications require the shared backend.</p></form>`,
      '<button class="button primary" form="doctorAvailabilityForm" type="submit">Save availability update</button>',
    );
    impact();
  }
  function impact() {
    const f = $("#doctorAvailabilityForm");
    if (!f) return;
    const v = Object.fromEntries(new FormData(f)),
      s = session(route.id);
    $("#delayFields").hidden = v.kind !== "delay";
    $("#leaveFields").hidden = v.kind !== "leave";
    const list =
      v.kind === "leave"
        ? S.data.sessions.filter(
            (x) =>
              x.doctorId === s.doctorId &&
              x.date >= v.from &&
              x.date <= v.to &&
              !x.replacementId,
          )
        : [s];
    const count = S.data.appointments.filter(
      (a) =>
        list.some((s) => s.id === a.sessionId) &&
        !["completed", "cancelled", "no-show"].includes(a.visit),
    ).length;
    $("#availabilityImpact").innerHTML =
      `<strong>${list.length} sessions · ${count} existing appointments</strong><p>${v.kind === "available" ? "Review any unresolved patient follow-up before reopening." : v.kind === "delay" ? "A delay label will be shown. Bookings stay open; you can pause them separately." : "New bookings will be paused. Existing patients will appear in the follow-up list."}</p>`;
  }
  function followups(id) {
    const s = session(id),
      rows = S.data.appointments.filter(
        (a) =>
          a.availabilityTask &&
          (a.availabilityTask.originSessionId === id || a.sessionId === id),
      );
    shell(
      "Affected patient follow-up",
      `<p class="section-intro">${esc(doctor(s.doctorId).name)} · ${dateLabel(s.date, true)}<br>${rows.filter((a) => a.availabilityTask.state !== "resolved").length} appointments need attention</p>${rows.map((a) => `<article class="doctor-patient-row"><div><strong>${esc(a.patient)}</strong><small>${esc(a.reference)} · ${esc(a.availabilityTask.state.replaceAll("-", " "))}</small>${a.availabilityTask.offer ? `<small>Offer: ${esc(doctor(session(a.availabilityTask.offer.sessionId)?.doctorId)?.name || "Doctor unavailable")} · ${esc(session(a.availabilityTask.offer.sessionId)?.date || "")} ${esc(a.availabilityTask.offer.time)}</small>` : ""}${a.availabilityTask.notes.map((n) => `<small>${dateTime(n.at)} · ${esc(n.text)}</small>`).join("")}</div>${a.availabilityTask.state !== "resolved" ? `<button class="button small" data-availability-patient="${a.id}">Next action</button>` : ""}</article>`).join("") || '<p class="muted">No active patients need follow-up for this session.</p>'}`,
    );
  }
  function patientAction(id, appointmentId) {
    const a = S.data.appointments.find((a) => a.id === appointmentId);
    shell(
      "Patient follow-up",
      `<p class="section-intro">${esc(a.patient)} · ${esc(a.reference)}</p><form id="availabilityPatientForm"><label class="field">Next action<select name="action"><option value="contacted">Record patient contacted</option><option value="keep-booking">Patient will keep the original appointment</option><option value="offer-time">Offer another time</option><option value="offer-doctor">Offer another doctor</option>${a.availabilityTask.state === "offer-pending" ? '<option value="accept-offer">Record agreement and move booking</option>' : ""}<option value="cancel-request">Request cancellation / support</option></select></label><div id="alternativeFields" hidden><label class="field">Alternative session<select name="sessionId">${S.data.sessions
        .filter(
          (s) =>
            s.id !== a.sessionId &&
            s.open &&
            s.date >= api.DAY &&
            !["absent", "leave"].includes(s.availability?.kind) &&
            api.booked(S.data, s.id) < s.capacity,
        )
        .map(
          (s) =>
            `<option value="${s.id}">${esc(doctor(s.doctorId).name)} · ${s.date} · ${s.start}–${s.end}</option>`,
        )
        .join(
          "",
        )}</select></label>${field("Offered appointment time", "time", "", "time", false)}</div><label class="field">Follow-up note<textarea name="note" required maxlength="600"></textarea></label><label class="check-field" id="offerAgreement" hidden><input name="agreed" type="checkbox"><span>The patient agreed to this alternative doctor / session. Existing price and payment stay unchanged. A different visit date resets arrival to Expected.</span></label><p class="definition">An offer does not move or reserve a booking. Acceptance rechecks availability. Cancellation requests are saved as local support drafts, not cancellations or refunds.</p></form>`,
      '<button class="button primary" form="availabilityPatientForm" type="submit">Save follow-up</button>',
    );
  }
  function render() {
    const { mode, id, options } = route;
    if (mode === "profile") profile(id);
    if (mode === "edit") editor(id);
    if (mode === "session") editSession(id);
    if (mode === "review") review(id);
    if (mode === "response") response(id, options.patient);
    if (mode === "availability") availability(id);
    if (mode === "followups") followups(id);
    if (mode === "patient") patientAction(id, options.patient);
  }
  async function croppedPhoto() {
    if (!rawPhoto) return draft.photo || "";
    const img = new Image();
    img.src = rawPhoto;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 320;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    canvas
      .getContext("2d")
      .drawImage(
        img,
        (img.naturalWidth - side) / 2,
        ((img.naturalHeight - side) * crop) / 100,
        side,
        side,
        0,
        0,
        320,
        320,
      );
    return canvas.toDataURL("image/jpeg", 0.85);
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || busy) return;
    try {
      if (b.dataset.doctorProfile) {
        stack = [];
        route = null;
        show("profile", b.dataset.doctorProfile);
      }
      if (b.dataset.doctorEdit) {
        draft = {
          ...doctor(b.dataset.doctorEdit),
          qualifications: structuredClone(
            doctor(b.dataset.doctorEdit).qualifications || [],
          ),
        };
        rawPhoto = null;
        crop = 50;
        show("edit", b.dataset.doctorEdit);
      }
      if (b.hasAttribute("data-doctor-back"))
        guarded(() => {
          if (stack.length) {
            route = stack.pop();
            render();
          } else close();
        });
      if (b.hasAttribute("data-doctor-close")) guarded(close);
      if (b.hasAttribute("data-qualification-add")) {
        capture();
        if (draft.qualifications.length >= 10)
          throw Error("Use up to 10 qualifications.");
        draft.qualifications.push({ degree: "", college: "" });
        editor(route.id);
        dirty = true;
      }
      if (b.hasAttribute("data-qualification-remove")) {
        capture();
        draft.qualifications.splice(Number(b.dataset.qualificationRemove), 1);
        editor(route.id);
        dirty = true;
      }
      if (b.hasAttribute("data-photo-remove")) {
        capture();
        draft.photo = "";
        rawPhoto = null;
        editor(route.id);
        dirty = true;
      }
      if (b.dataset.reviewChange) {
        stack = [];
        route = null;
        show("review", b.dataset.reviewChange);
      }
      if (b.dataset.sessionResponse)
        show("response", route.id, { patient: b.dataset.sessionResponse });
      if (b.dataset.doctorPause) {
        stack = [];
        route = { mode: "pause", id: b.dataset.doctorPause, options: {} };
        shell(
          "Pause new bookings",
          `<form id="doctorPauseForm"><label class="field">Reason<textarea name="reason" required maxlength="600"></textarea></label><p class="definition">Existing appointments remain confirmed. An administrator can reopen bookings.</p></form>`,
          '<button class="button primary" type="submit" form="doctorPauseForm">Pause new bookings</button>',
        );
      }
      if (b.dataset.doctorAvailability) {
        stack = [];
        route = null;
        show("availability", b.dataset.doctorAvailability);
      }
      if (b.dataset.availabilityFollowup) {
        stack = [];
        route = null;
        show("followups", b.dataset.availabilityFollowup);
      }
      if (b.dataset.availabilityPatient)
        show("patient", route.id, { patient: b.dataset.availabilityPatient });
      if (b.name === "saveDraft") {
        await submitDoctorProfile(true, b);
        return;
      }
      if (b.dataset.sessionWithdraw || b.dataset.sessionApply) {
        busy = true;
        const id = b.dataset.sessionWithdraw || b.dataset.sessionApply;
        await api.finishSessionChange(id, !!b.dataset.sessionApply);
        await refresh();
        route = { mode: "review", id, options: {} };
        render();
        toast(
          b.dataset.sessionApply
            ? "Agreed bookings moved locally; payments preserved."
            : "Request withdrawn. Bookings remain paused.",
        );
      }
    } catch (error) {
      if (modal.open) $("#doctorError").textContent = error.message;
      else toast(error.message);
    } finally {
      busy = false;
    }
  });
  modal.addEventListener("change", async (e) => {
    if (e.target.id === "doctorPhotoFile")
      try {
        capture();
        const f = e.target.files[0];
        if (!f) return;
        if (
          !["image/jpeg", "image/png"].includes(f.type) ||
          f.size > 2 * 1024 * 1024
        )
          throw Error("Choose a JPG or PNG up to 2 MB.");
        const sig = new Uint8Array(await f.slice(0, 8).arrayBuffer());
        if (
          !(
            (sig[0] === 255 && sig[1] === 216 && sig[2] === 255) ||
            (sig[0] === 137 && sig[1] === 80 && sig[2] === 78 && sig[3] === 71)
          )
        )
          throw Error("The file is not a valid JPG or PNG.");
        const url = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = rej;
          r.readAsDataURL(f);
        });
        const img = new Image();
        img.src = url;
        await img.decode();
        if (!e.target.isConnected || !modal.open || route?.mode !== "edit")
          return;
        rawPhoto = url;
        crop = 50;
        editor(route.id);
        dirty = true;
      } catch (error) {
        if (e.target.isConnected && modal.open && $("#doctorError"))
          $("#doctorError").textContent = error.message;
      }
    if (e.target.closest("#doctorAvailabilityForm")) impact();
    if (e.target.matches("#sessionResponseForm [name=state]")) {
      $("#patientAgreement").hidden = e.target.value !== "accepted";
      $("#patientAgreement input").required = e.target.value === "accepted";
    }
    if (e.target.matches("#availabilityPatientForm [name=action]")) {
      const offer = e.target.value.startsWith("offer-");
      $("#alternativeFields").hidden = !offer;
      const agreement = ["accept-offer", "keep-booking"].includes(
        e.target.value,
      );
      $("#offerAgreement").hidden = !agreement;
      $("#offerAgreement input").required = agreement;
      $("#offerAgreement input").checked = false;
      $("#offerAgreement span").textContent =
        e.target.value === "keep-booking"
          ? "The patient agreed to keep the original appointment after the availability update."
          : "The patient agreed to this alternative doctor / session. Existing price and payment stay unchanged. A different visit date resets arrival to Expected.";
      const select = $("#alternativeFields [name=sessionId]");
      const patient = S.data.appointments.find(
        (a) => a.id === route.options.patient,
      );
      const candidates = S.data.sessions.filter(
        (s) =>
          s.id !== patient.sessionId &&
          s.open &&
          s.date >= api.DAY &&
          !s.replacementId &&
          s.changeRequest?.status !== "pending" &&
          doctor(s.doctorId)?.active &&
          !["absent", "leave"].includes(s.availability?.kind) &&
          api.booked(S.data, s.id) < s.capacity &&
          (e.target.value === "offer-time"
            ? s.doctorId === patient.doctorId
            : s.doctorId !== patient.doctorId),
      );
      select.innerHTML = candidates.length
        ? candidates
            .map(
              (s) =>
                `<option value="${s.id}">${esc(doctor(s.doctorId).name)} · ${dateLabel(s.date, true)} · ${timeLabel(s.start)}–${timeLabel(s.end)}</option>`,
            )
            .join("")
        : '<option value="">No available sessions — ask the administrator to add one</option>';
      select.required = offer;
      const time = $("#alternativeFields [name=time]");
      time.required = offer;
      time.value = offer && candidates.length ? candidates[0].start : "";
    }
    if (e.target.matches("#availabilityPatientForm [name=sessionId]"))
      $("#alternativeFields [name=time]").value =
        session(e.target.value)?.start || "";
  });
  modal.addEventListener("input", (e) => {
    if (e.target.id === "doctorPhotoCrop") {
      crop = Number(e.target.value);
      const previewImg = $(".photo-crop-preview img");
      if (previewImg) previewImg.style.objectPosition = `50% ${crop}%`;
    }
  });
  async function submitDoctorProfile(isDraft, button) {
    if (busy) return;
    busy = true;
    if (button) button.disabled = true;
    $("#doctorError").textContent = "";
    try {
      const id = route.id;
      capture();
      const d = await api.saveDoctorProfile(
        {
          ...draft,
          photo: await croppedPhoto(),
          draft: isDraft,
          publishDraft: doctor(id)?.profileStatus === "draft",
        },
        id,
      );
      await refresh();
      stack = [];
      rawPhoto = null;
      show("profile", d.id, {}, false);
      toast("Doctor profile saved locally.");
    } catch (error) {
      $("#doctorError").textContent = error.message;
    } finally {
      busy = false;
      if (button) button.disabled = false;
    }
  }
  modal.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (e.target.id === "doctorProfileForm") {
      await submitDoctorProfile(e.submitter?.name === "saveDraft", e.submitter);
      return;
    }
    if (busy) return;
    busy = true;
    const button = e.submitter;
    if (button) button.disabled = true;
    $("#doctorError").textContent = "";
    try {
      const f = e.target,
        fd = new FormData(f),
        v = Object.fromEntries(fd),
        id = route.id;
      if (f.id === "doctorPauseForm") {
        await api.pauseDoctorBookings(id, v.reason);
        await refresh();
        close();
        toast("New bookings paused. Existing appointments kept.");
      }
      if (f.id === "doctorSessionForm") {
        const s = id ? session(id) : null,
          count = s ? api.booked(S.data, id) : 0;
        if (count) v.doctorId = s.doctorId;
        const changed =
          count && ["date", "start", "end"].some((k) => v[k] !== s[k]);
        if (changed) {
          await api.proposeSessionChange(id, v);
          await refresh();
          show("review", id, {}, false);
        } else {
          await api.saveSession(v, id);
          await refresh();
          close();
        }
        toast(
          changed
            ? "Change proposed. Review each affected patient."
            : "Session saved.",
        );
      }
      if (f.id === "sessionResponseForm") {
        if (v.state === "accepted" && !fd.has("agreed"))
          throw Error("Confirm patient agreement.");
        await api.reviewSessionPatient(
          id,
          route.options.patient,
          v.state,
          v.time,
          v.note,
        );
        await refresh();
        route = stack.pop() || { mode: "review", id, options: {} };
        render();
      }
      if (f.id === "doctorAvailabilityForm") {
        await api.updateDoctorAvailability(id, v);
        await refresh();
        show("followups", id, {}, false);
        toast("Availability updated locally. No patient messages were sent.");
      }
      if (f.id === "availabilityPatientForm") {
        await api.updateAvailabilityPatient(route.options.patient, {
          ...v,
          agreed: fd.has("agreed"),
        });
        await refresh();
        route = stack.pop() || { mode: "followups", id, options: {} };
        render();
        toast("Patient follow-up saved locally.");
      }
    } catch (error) {
      $("#doctorError").textContent = error.message;
    } finally {
      busy = false;
      if (button) button.disabled = false;
    }
  });
  return {
    avatar,
    link,
    add() {
      draft = { qualifications: [{ degree: "", college: "" }] };
      rawPhoto = null;
      crop = 50;
      stack = [];
      route = null;
      show("edit", null);
    },
    editSession(id) {
      stack = [];
      route = null;
      show("session", id);
    },
    availabilityLabel(s) {
      return s.replacementId
        ? "Replaced session"
        : s.changeRequest?.status === "pending"
          ? "Schedule change under review"
          : s.availability?.kind === "delay"
            ? "Delayed · " +
              (s.availability.eta
                ? timeLabel(s.availability.eta)
                : "arrival time unknown")
            : ["absent", "leave"].includes(s.availability?.kind)
              ? "Doctor unavailable"
              : "";
    },
  };
};
