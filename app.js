const partnerService = window.partnerService;

const state = {
  role: 'frontdesk',
  view: 'bookings',
  bookingTab: 'today',
  facilityTab: 'profile',
  bookings: [],
  sessions: [],
  workspace: null,
  selectedBookingId: null,
  selectedSessionId: 'ses_mon',
  dialogAction: null
};

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function requireManager() {
  if (state.role === 'manager') return true;
  showToast('Practice settings are available in the manager demo role.');
  return false;
}

function applyRole() {
  const manager = state.role === 'manager';
  $('#practiceSettingsNav').hidden = !manager;
  $('#roleLabel').textContent = `${manager ? 'Practice manager' : 'Front desk'} · Demo access`;
  $('#addSessionButton').hidden = !manager;
  $('#editCapacityButton').hidden = !manager;
  if (!manager) {
    $('#facilityContent').replaceChildren();
    if (state.view === 'facility') showView('bookings');
  }
}

function changeRole(role) {
  state.role = role === 'manager' ? 'manager' : 'frontdesk';
  $('#actionDialog').close();
  state.dialogAction = null;
  closeDrawer();
  closeSupport();
  applyRole();
  if (state.view === 'facility') renderFacility();
}

const iconPaths = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-5h4v5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  heart: '<path d="M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-4 4 2 10 8 15 6-5 12-11 8-15Z"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v1"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/>'
};
const icon = name => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.calendar}</svg>`;
$$('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));

function renderDailyOverview() {
  const today = state.bookings.filter(item => item.date === '2026-11-01');
  const metrics = [
    { label: 'Appointments today', value: today.length, note: 'Your platform bookings', icon: 'calendar', status: 'all', tone: 'blue' },
    { label: 'Awaiting arrival', value: today.filter(item => item.state === 'confirmed' && item.arrival !== 'arrived').length, note: 'Confirmed and expected', icon: 'clock', status: 'confirmed', tone: 'violet' },
    { label: 'Checked in', value: today.filter(item => item.arrival === 'arrived' && item.visitOutcome !== 'finished').length, note: 'Arrival recorded', icon: 'users', status: 'arrived', tone: 'teal' },
    { label: 'Visits finished', value: today.filter(item => item.visitOutcome === 'finished').length, note: 'Operationally completed', icon: 'check', status: 'finished', tone: 'green' }
  ];
  $('#dailyMetrics').innerHTML = metrics.map(m => `<button class="metric-card ${m.tone}" data-metric="${m.status}"><span class="metric-label">${m.label}</span><span class="metric-icon">${icon(m.icon)}</span><strong>${String(m.value).padStart(2, '0')}</strong><span class="metric-note">${m.note}</span><span class="metric-arrow">↗</span></button>`).join('');
  $$('[data-metric]').forEach(button => button.addEventListener('click', () => { $('#statusFilter').value = button.dataset.metric; $('#bookingSearch').value = ''; $('#providerFilter').value = 'all'; setBookingTab('today'); }));
  $('#attentionTasks').innerHTML = attentionBookings().map(item => `<button class="attention-task" data-task="${item.id}"><span class="task-dot ${item.state}"></span><span><strong>${item.state === 'requested' ? 'Confirm appointment' : 'Review time change'}</strong><span>${escapeHtml(item.patient)} · ${escapeHtml(item.time)}</span><small>${item.date === '2026-11-01' ? 'Today' : escapeHtml(item.date)} · ${escapeHtml(item.reference)}</small></span><span class="task-arrow">›</span></button>`).join('') || '<div class="all-clear">✓ All caught up.<p>No requests need your attention.</p></div>';
  $$('[data-task]').forEach(button => button.addEventListener('click', () => openBooking(button.dataset.task)));
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function populateProviderControls() {
  if (!state.workspace) return;
  const activeProviders = state.workspace.providers.filter(provider => provider.active);
  const filter = $('#providerFilter');
  const availability = $('#availabilityProvider');
  const filterValue = filter.value || 'all';
  const availabilityValue = availability.value;
  filter.innerHTML = `<option value="all">All doctors</option>${activeProviders.map(provider => `<option value="${escapeHtml(provider.name)}">${escapeHtml(provider.name)}</option>`).join('')}`;
  availability.innerHTML = activeProviders.map(provider => `<option value="${escapeHtml(provider.name)}">${escapeHtml(provider.name)}</option>`).join('');
  filter.value = [...filter.options].some(option => option.value === filterValue) ? filterValue : 'all';
  availability.value = [...availability.options].some(option => option.value === availabilityValue) ? availabilityValue : activeProviders[0]?.name || '';
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function setBusy(button, busy, label = 'Working…') {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}

function stateLabel(booking) {
  if (booking.visitOutcome === 'finished') return { label: 'Visit finished', className: 'finished' };
  if (booking.arrival === 'arrived') return { label: 'Arrived', className: 'arrived' };
  const labels = {
    requested: 'Needs confirmation',
    confirmed: 'Confirmed',
    'change-pending': 'Change pending',
    cancelled: 'Cancelled',
    declined: 'Declined'
  };
  return { label: labels[booking.state] || booking.state, className: booking.state };
}

function attentionBookings() {
  return state.bookings.filter(item => item.state === 'requested' || item.state === 'change-pending' || item.issue);
}

function renderAttention() {
  const count = attentionBookings().length;
  $('#attentionCount').textContent = count;
  $('#tabAttentionCount').textContent = count;
  $('#attentionBanner').hidden = count === 0;
  if (count) {
    $('#attentionTitle').textContent = `${count} booking${count === 1 ? '' : 's'} need attention`;
    $('#attentionCopy').textContent = count === 1 ? 'Resolve the outstanding request or change.' : 'Resolve pending requests and patient responses.';
  }
}

function filteredBookings() {
  const query = $('#bookingSearch').value.trim().toLowerCase();
  const provider = $('#providerFilter').value;
  const status = $('#statusFilter').value;
  let rows = state.bookings.filter(item => {
    if (state.bookingTab === 'today' && item.date !== '2026-11-01') return false;
    if (state.bookingTab === 'attention' && !(item.state === 'requested' || item.state === 'change-pending' || item.issue)) return false;
    if (state.bookingTab === 'upcoming' && item.date <= '2026-11-01') return false;
    if (provider !== 'all' && item.provider !== provider) return false;
    if (status !== 'all') {
      if (status === 'finished' && item.visitOutcome !== 'finished') return false;
      if (status === 'arrived' && (item.arrival !== 'arrived' || item.visitOutcome === 'finished')) return false;
      if (status === 'confirmed' && (item.state !== 'confirmed' || item.arrival === 'arrived')) return false;
      if (!['arrived', 'finished', 'confirmed'].includes(status) && item.state !== status) return false;
    }
    if (query && ![item.patient, item.patientId, item.reference, item.provider].some(value => value.toLowerCase().includes(query))) return false;
    return true;
  });
  const minutes = value => { const [,h,m,period] = value.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i) || []; return period ? (Number(h) % 12 + (period.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m) : Number(h) * 60 + Number(m); };
  return rows.sort((a, b) => a.date.localeCompare(b.date) || minutes(a.time) - minutes(b.time));
}

function renderBookings() {
  renderAttention();
  renderDailyOverview();
  const titles = { today: 'Today · 1 November', attention: 'Needs attention', upcoming: 'Upcoming bookings' };
  $('#listTitle').textContent = titles[state.bookingTab];
  $('#listSummary').textContent = state.bookingTab === 'attention' ? 'Requests and changes requiring a person' : 'Showing shared-platform bookings';
  const rows = filteredBookings();
  $('#visibleCount').textContent = `${rows.length} appointment${rows.length === 1 ? '' : 's'} · Select a patient to view details`;
  $('#bookingList').hidden = rows.length === 0;
  $('#bookingEmpty').hidden = rows.length !== 0;
  $('#bookingList').innerHTML = rows.map(item => {
    const displayState = stateLabel(item);
    const action = item.visitOutcome === 'finished' ? null : item.state === 'requested' ? 'confirm' : item.state === 'confirmed' && item.arrival !== 'arrived' ? 'arrive' : null;
    const initials = item.patient.split(' ').map(part => part[0]).slice(0,2).join('');
    return `
      <div class="booking-row" data-booking-id="${item.id}">
        <span class="time-cell"><strong>${escapeHtml(item.time)}</strong><span>${item.date === '2026-11-01' ? 'Today' : escapeHtml(item.date)}</span></span>
        <button class="patient-cell patient-link" data-open="${item.id}" aria-label="Open appointment for ${escapeHtml(item.patient)}"><span class="patient-avatar tone-${item.id.slice(-1) % 4}">${escapeHtml(initials)}</span><span><strong>${escapeHtml(item.patient)}</strong><span>${escapeHtml(item.patientId)} · ${escapeHtml(item.reference)}</span></span></button>
        <span class="provider-cell"><strong>${escapeHtml(item.provider)}</strong><span>${escapeHtml(item.type)}</span></span>
        <span class="state-pill ${displayState.className}">${displayState.label}</span>
        <button class="row-action ${action ? 'action-' + action : ''}" ${action ? `data-quick="${action}" data-id="${item.id}"` : `data-open="${item.id}"`}>${action === 'confirm' ? 'Confirm' : action === 'arrive' ? 'Check in' : 'View details'}<span aria-hidden="true">${action === 'arrive' ? ' +' : ' →'}</span></button>
      </div>`;
  }).join('');
  $$('[data-open]').forEach(button => button.addEventListener('click', () => openBooking(button.dataset.open)));
  $$('[data-quick]').forEach(button => button.addEventListener('click', () => handleBookingAction(button.dataset.quick, state.bookings.find(item => item.id === button.dataset.id))));
}

function setBookingTab(tab) {
  state.bookingTab = tab;
  $$('[data-booking-tab]').forEach(button => {
    const active = button.dataset.bookingTab === tab;
    button.classList.toggle('active', active);
    if (button.getAttribute('role') === 'tab') button.setAttribute('aria-selected', String(active));
  });
  renderBookings();
}

function bookingDrawerMarkup(booking) {
  const displayState = stateLabel(booking);
  const issue = booking.issue ? `<div class="impact-box"><strong>Needs attention</strong><span>${escapeHtml(booking.issue)}</span></div>` : '';
  return `
    <div class="booking-identity">
      <span class="state-pill ${displayState.className}">${displayState.label}</span>
      <h3>${escapeHtml(booking.patient)}</h3>
      <p>Patient ID: ${escapeHtml(booking.patientId)}</p>
    </div>
    <section class="detail-section">
      ${issue}
      <strong>Appointment</strong>
      <div class="detail-grid">
        <div class="detail-item"><span>Booking number</span><strong>${escapeHtml(booking.reference)}</strong></div>
        <div class="detail-item"><span>Date and time</span><strong>${escapeHtml(booking.date)} · ${escapeHtml(booking.time)}</strong></div>
        <div class="detail-item"><span>Doctor</span><strong>${escapeHtml(booking.provider)}</strong></div>
        <div class="detail-item"><span>Visit type</span><strong>${escapeHtml(booking.type)}</strong></div>
        <div class="detail-item"><span>Booking source</span><strong>${escapeHtml(booking.source)}</strong></div>
        <div class="detail-item"><span>Arrival</span><strong>${booking.arrival === 'arrived' ? `Recorded · ${escapeHtml(booking.arrivedAt)}` : 'Not recorded'}</strong></div>
      </div>
    </section>
    <section class="detail-section">
      <strong>Patient and arrival information</strong>
      <div class="detail-grid">
        <div class="detail-item"><span>Patient</span><strong>${escapeHtml(booking.patient)} · ${escapeHtml(booking.patientId)}</strong></div>
        <div class="detail-item"><span>Contact</span><strong>${escapeHtml(booking.phone)}</strong></div>
        <div class="detail-item"><span>Reason shared for visit</span><strong>${escapeHtml(booking.note)}</strong></div>
        ${state.workspace.facility.instructions ? `<div class="detail-item"><span>Current practice directions</span><strong>${escapeHtml(state.workspace.facility.instructions)}</strong></div>` : ''}
      </div>
    </section>
    <section class="detail-section">
      <strong>Activity history</strong>
      <div class="history">
        ${booking.history.map(event => `<div class="history-event"><strong>${escapeHtml(event.label)}</strong><span>${escapeHtml(event.at)} · ${escapeHtml(event.actor)}</span></div>`).join('')}
      </div>
    </section>`;
}

function drawerActions(booking) {
  const actions = [];
  if (booking.state === 'requested') {
    actions.push('<button class="button secondary" data-action="decline">Decline</button>');
    actions.push('<button class="button primary" data-action="confirm">Confirm booking</button>');
  } else if (booking.state === 'confirmed' && booking.arrival !== 'arrived') {
    actions.push('<button class="button danger-quiet" data-action="cancel">Cancel booking</button>');
    actions.push('<button class="button secondary" data-action="reschedule">Offer another time</button>');
    actions.push('<button class="button primary" data-action="arrive">Mark arrived</button>');
  } else if (booking.state === 'change-pending') {
    actions.push('<button class="button danger-quiet" data-action="cancel">Cancel booking</button>');
    actions.push('<button class="button secondary" data-action="reschedule">Change alternative</button>');
  } else if (booking.arrival === 'arrived' && booking.visitOutcome !== 'finished') {
    actions.push('<button class="button secondary" data-action="finish">Record visit finished</button>');
  }
  return actions.join('') || '<span style="color:var(--muted);font-size:11px">No operational actions are available for this booking.</span>';
}

function openBooking(id) {
  const booking = state.bookings.find(item => item.id === id);
  if (!booking) return;
  state.selectedBookingId = id;
  $('#drawerTitle').textContent = `${booking.reference} · ${booking.time}`;
  $('#drawerBody').innerHTML = bookingDrawerMarkup(booking);
  $('#drawerFooter').innerHTML = drawerActions(booking);
  $('#bookingDrawer').classList.add('open');
  $('#bookingDrawer').setAttribute('aria-hidden', 'false');
  $('#drawerBackdrop').classList.add('show');
  $('#closeDrawerButton').focus();
  $$('#drawerFooter [data-action]').forEach(button => button.addEventListener('click', () => handleBookingAction(button.dataset.action, booking)));
}

function closeDrawer() {
  $('#bookingDrawer').classList.remove('open');
  $('#bookingDrawer').setAttribute('aria-hidden', 'true');
  $('#drawerBackdrop').classList.remove('show');
  state.selectedBookingId = null;
}

function dialogFields(action, booking) {
  if (action === 'confirm') {
    return { eyebrow: 'CONFIRM BOOKING', title: `Confirm ${booking.patient}'s appointment?`, button: 'Confirm booking', body: `<p class="dialog-copy">${escapeHtml(booking.provider)} · ${escapeHtml(booking.date)} at ${escapeHtml(booking.time)}. The patient will receive a confirmation with the facility's arrival instructions.</p>` };
  }
  if (action === 'arrive') {
    return { eyebrow: 'RECORD ARRIVAL', title: `Mark ${booking.patient} as arrived?`, button: 'Mark arrived', body: `<p class="dialog-copy">Confirm the correct patient and booking before recording arrival.</p><div class="impact-box"><strong>${escapeHtml(booking.reference)} · ${escapeHtml(booking.provider)}</strong><span>${escapeHtml(booking.date)} at ${escapeHtml(booking.time)}</span></div>` };
  }
  if (action === 'decline' || action === 'cancel') {
    return { eyebrow: action === 'decline' ? 'DECLINE REQUEST' : 'CANCEL BOOKING', title: action === 'decline' ? `Decline ${booking.patient}'s request?` : `Cancel ${booking.patient}'s booking?`, button: action === 'decline' ? 'Decline request' : 'Cancel booking', body: `<p class="dialog-copy">The patient will receive the reason you record below.</p><label class="field"><span>Reason *</span><select name="reason" required><option value="">Select a reason</option><option>Doctor unavailable</option><option>No suitable capacity</option><option>Facility closed</option><option>Requested by patient</option><option>Other operational reason</option></select></label>` };
  }
  if (action === 'reschedule') {
    return { eyebrow: 'OFFER AN ALTERNATIVE', title: `Offer another time for ${booking.patient}`, button: 'Send alternative', body: `<p class="dialog-copy">The original booking remains until the patient accepts this alternative.</p><div class="form-grid"><label class="field"><span>Alternative date *</span><input type="date" name="date" value="2026-11-04" required></label><label class="field"><span>Alternative time *</span><input type="time" name="time" value="16:30" required></label><label class="field full-width"><span>Reason *</span><select name="reason" required><option>Doctor unavailable</option><option>Schedule adjustment</option><option>Requested by patient</option></select></label></div>` };
  }
  if (action === 'finish') {
    return { eyebrow: 'OPERATIONAL UPDATE', title: `Record ${booking.patient}'s visit as finished?`, button: 'Record visit finished', body: '<p class="dialog-copy">This closes the appointment operationally. It does not create or finalise a clinical record.</p>' };
  }
  return { eyebrow: 'CONFIRM ACTION', title: 'Review this action', button: 'Confirm', body: '' };
}

function handleBookingAction(action, booking) {
  const content = dialogFields(action, booking);
  state.dialogAction = { type: 'booking', action, bookingId: booking.id };
  $('#dialogEyebrow').textContent = content.eyebrow;
  $('#dialogTitle').textContent = content.title;
  $('#dialogBody').innerHTML = content.body;
  $('#dialogConfirmButton').textContent = content.button;
  $('#actionDialog').showModal();
}

async function submitDialog(event) {
  event.preventDefault();
  if (!state.dialogAction) return;
  const submitter = event.submitter;
  if (submitter?.value === 'cancel') {
    $('#actionDialog').close();
    return;
  }
  const confirmButton = $('#dialogConfirmButton');
  const formData = new FormData($('#actionForm'));
  const { type, action, bookingId, sessionId } = state.dialogAction;
  if ((['add-session', 'add-provider', 'invite-team'].includes(type) || (type === 'session' && action === 'capacity')) && !requireManager()) return;
  try {
    setBusy(confirmButton, true);
    if (type === 'booking') {
      if (action === 'confirm') await partnerService.confirmBooking(bookingId);
      if (action === 'arrive') await partnerService.recordArrival(bookingId);
      if (action === 'decline') {
        if (!formData.get('reason')) throw new Error('Choose a reason before declining the request.');
        await partnerService.declineBooking(bookingId, formData.get('reason'));
      }
      if (action === 'cancel') {
        if (!formData.get('reason')) throw new Error('Choose a reason before cancelling.');
        await partnerService.cancelBooking(bookingId, formData.get('reason'));
      }
      if (action === 'reschedule') {
        const date = formData.get('date');
        const time = formData.get('time');
        if (!date || !time) throw new Error('Choose an alternative date and time.');
        await partnerService.proposeAlternative(bookingId, date, time, formData.get('reason'));
      }
      if (action === 'finish') await partnerService.finishVisit(bookingId);
      state.bookings = await partnerService.listBookings();
      renderBookings();
      $('#actionDialog').close();
      closeDrawer();
      showToast({ confirm: 'Booking confirmed and patient update prepared.', arrive: 'Arrival recorded.', decline: 'Request declined and patient update prepared.', cancel: 'Booking cancelled and capacity released.', reschedule: 'Alternative sent. Waiting for patient acceptance.', finish: 'Visit finished operationally. No clinical record was created.' }[action]);
    }
    if (type === 'session') {
      const changes = action === 'close' ? { state: 'closed' } : { capacity: Number(formData.get('capacity')) };
      await partnerService.updateSession(sessionId, changes);
      state.sessions = await partnerService.listSessions($('#availabilityProvider').value);
      renderWeek();
      $('#actionDialog').close();
      showToast(action === 'close' ? 'New bookings stopped. Existing bookings were kept.' : 'Platform capacity updated.');
    }
    if (type === 'add-booking') {
      const payload = Object.fromEntries(formData.entries());
      if (!payload.patient || !payload.date || !payload.time) throw new Error('Complete the required booking details.');
      payload.arrived = formData.get('arrived') === 'on';
      await partnerService.addBooking(payload);
      state.bookings = await partnerService.listBookings();
      setBookingTab(payload.date === '2026-11-01' ? 'today' : 'upcoming');
      $('#actionDialog').close();
      showToast(`${payload.source} booking added.`);
    }
    if (type === 'add-session') {
      const payload = Object.fromEntries(formData.entries());
      if (!payload.date || !payload.start || !payload.end || !payload.provider || !payload.capacity) throw new Error('Complete the required session details.');
      const added = await partnerService.addSession(payload);
      $('#availabilityProvider').value = payload.provider;
      state.sessions = await partnerService.listSessions(payload.provider);
      state.selectedSessionId = added.id;
      renderWeek();
      $('#actionDialog').close();
      showToast('Platform booking session added.');
    }
    if (type === 'add-provider') {
      const payload = Object.fromEntries(formData.entries());
      if (!payload.name || !payload.speciality) throw new Error('Complete the provider name and speciality.');
      await partnerService.addProvider(payload);
      state.workspace = await partnerService.getWorkspace();
      populateProviderControls();
      renderFacility('providers');
      $('#actionDialog').close();
      showToast('Provider added to the facility.');
    }
    if (type === 'invite-team') {
      const payload = Object.fromEntries(formData.entries());
      if (!payload.name || !payload.email) throw new Error('Complete the team member name and email.');
      await partnerService.inviteTeamMember(payload);
      state.workspace = await partnerService.getWorkspace();
      renderFacility('team');
      $('#actionDialog').close();
      showToast('Team invitation prepared.');
    }
    if (type === 'support') {
      const payload = Object.fromEntries(formData.entries());
      if (!payload.description) throw new Error('Describe the issue before submitting the request.');
      await partnerService.addSupportRequest(payload);
      $('#actionDialog').close();
      showToast('Support request submitted with operational context.');
    }
  } catch (error) {
    showToast(error.message || 'The action could not be completed. Try again.');
  } finally {
    setBusy(confirmButton, false);
  }
}

function renderWeek() {
  const grid = $('#weekGrid');
  if (!state.sessions.length) {
    grid.innerHTML = '<div class="calendar-empty"><strong>No platform sessions yet</strong><span>Add a session only for capacity you want the shared platform to offer.</span></div>';
    state.selectedSessionId = null;
    $('#sessionTitle').textContent = 'No session selected';
    $('#sessionProvider').textContent = `${$('#availabilityProvider').value} · Add a session to begin`;
    $('#capacityRemaining').textContent = '—';
    $('#capacityConfirmed').textContent = '—';
    $('#capacityTotal').textContent = 'Not configured';
    $('#capacityBar').style.width = '0%';
    $('#closeSessionButton').disabled = true;
    $('#editCapacityButton').disabled = true;
    return;
  }
  grid.innerHTML = state.sessions.map(session => {
    const remaining = Math.max(0, session.capacity - session.confirmed);
    return `<div class="day-column"><div class="day-heading"><strong>${session.day}</strong><span>${session.label}</span></div><button class="session-card ${session.state} ${session.id === state.selectedSessionId ? 'selected' : ''}" data-session-id="${session.id}"><strong>${session.start}${session.end ? `–${session.end}` : ''}</strong><span>${session.state === 'closed' ? 'Closed' : `${remaining} slot${remaining === 1 ? '' : 's'} left`}</span><small>${session.confirmed} confirmed</small></button></div>`;
  }).join('');
  $$('.session-card').forEach(button => button.addEventListener('click', () => selectSession(button.dataset.sessionId)));
  selectSession(state.selectedSessionId, false);
}

function selectSession(id, rerender = true) {
  const session = state.sessions.find(item => item.id === id) || state.sessions[0];
  if (!session) return;
  state.selectedSessionId = session.id;
  if (rerender) renderWeek();
  const remaining = Math.max(0, session.capacity - session.confirmed);
  $('#sessionTitle').textContent = `${session.day} ${session.label} · ${session.start}${session.end ? `–${session.end}` : ''}`;
  $('#sessionProvider').textContent = `${session.provider} · General consultation`;
  $('#capacityRemaining').textContent = remaining;
  $('#capacityConfirmed').textContent = session.confirmed;
  $('#capacityTotal').textContent = `${session.capacity} appointments`;
  $('#capacityBar').style.width = session.capacity ? `${Math.min(100, session.confirmed / session.capacity * 100)}%` : '0%';
  $('#closeSessionButton').textContent = session.state === 'closed' ? 'Session is closed' : 'Stop new bookings';
  $('#closeSessionButton').disabled = session.state === 'closed';
  $('#editCapacityButton').disabled = session.capacity === 0;
}

function openSessionDialog(action) {
  if (action === 'capacity' && !requireManager()) return;
  const session = state.sessions.find(item => item.id === state.selectedSessionId);
  if (!session) return;
  state.dialogAction = { type: 'session', action, sessionId: session.id };
  if (action === 'close') {
    $('#dialogEyebrow').textContent = 'STOP NEW BOOKINGS';
    $('#dialogTitle').textContent = `Close ${session.day} ${session.label} to new bookings?`;
    $('#dialogBody').innerHTML = `<div class="impact-box"><strong>${session.confirmed} confirmed booking${session.confirmed === 1 ? '' : 's'} will remain</strong><span>This action closes only the ${Math.max(0, session.capacity - session.confirmed)} unbooked platform slots. It does not cancel existing appointments.</span></div><p class="dialog-copy">Use a session-change workflow separately if the doctor cannot see confirmed patients.</p>`;
    $('#dialogConfirmButton').textContent = 'Stop new bookings';
  } else {
    $('#dialogEyebrow').textContent = 'PLATFORM CAPACITY';
    $('#dialogTitle').textContent = `Edit capacity for ${session.day} ${session.label}`;
    $('#dialogBody').innerHTML = `<p class="dialog-copy">Capacity cannot be lower than the ${session.confirmed} bookings already confirmed.</p><label class="field"><span>Total platform capacity *</span><input type="number" name="capacity" min="${session.confirmed}" max="30" value="${session.capacity}" required></label>`;
    $('#dialogConfirmButton').textContent = 'Save capacity';
  }
  $('#actionDialog').showModal();
}

function renderFacility(tab = state.facilityTab) {
  if (state.role !== 'manager' || !state.workspace) return;
  state.facilityTab = tab;
  $$('.facility-tab').forEach(button => {
    const active = button.dataset.facilityTab === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  const facility = state.workspace.facility;
  const content = $('#facilityContent');
  if (tab === 'profile') {
    content.innerHTML = `<div class="section-heading"><div><h2>Public profile</h2><p>Patients see this information before and after booking.</p></div><span class="profile-complete">Verified partner</span></div><form id="profileForm"><div class="form-grid"><label class="field"><span>Facility name *</span><input name="name" value="${escapeHtml(facility.name)}" required></label><label class="field"><span>Public contact number *</span><input name="phone" value="${escapeHtml(facility.phone)}" required></label><label class="field full-width"><span>Address *</span><input name="address" value="${escapeHtml(facility.address)}" required></label><label class="field"><span>Booking email *</span><input type="email" name="email" value="${escapeHtml(facility.email)}" required></label><label class="field"><span>Branch</span><input value="${escapeHtml(facility.branch)}" disabled></label></div><div class="form-actions"><button class="button primary" type="submit">Save public profile</button></div></form>`;
    $('#profileForm').addEventListener('submit', saveProfile);
  }
  if (tab === 'providers') {
    content.innerHTML = `<div class="section-heading"><div><h2>Bookable doctors</h2><p>Doctors can be listed without receiving a portal account.</p></div><button class="button primary" id="addProviderButton">Add doctor</button></div><div class="settings-list">${state.workspace.providers.map((provider, index) => `<div class="settings-row"><span class="settings-icon">${String(index + 1).padStart(2, '0')}</span><span><strong>${escapeHtml(provider.name)}</strong><span>${escapeHtml(provider.speciality)} · ${escapeHtml(provider.booking)}</span></span><button class="toggle ${provider.active ? 'on' : ''}" data-provider-id="${provider.id}" aria-label="${provider.active ? 'Disable' : 'Enable'} ${escapeHtml(provider.name)}"></button></div>`).join('')}</div>`;
    $$('.toggle[data-provider-id]').forEach(button => button.addEventListener('click', () => toggleProvider(button.dataset.providerId)));
    $('#addProviderButton').addEventListener('click', showAddProvider);
  }
  if (tab === 'instructions') {
    content.innerHTML = `<div class="section-heading"><div><h2>Patient instructions</h2><p>Set once for your practice. Intended for the patient app after booking.</p></div></div>
      <form id="instructionsForm"><label class="field"><span>Before your visit <small>(optional)</small></span><textarea name="instructions" maxlength="600" aria-describedby="instructionsHelp" placeholder="For example: Report to reception on the ground floor.">${escapeHtml(facility.instructions || '')}</textarea></label>
      <p class="instructions-help" id="instructionsHelp">Use this for directions, reception location or what to bring. Keep appointment timing in Booking rules. Front-desk staff do not need to enter this for each booking.</p>
      <section class="patient-preview" aria-label="Patient app preview"><span class="eyebrow">PATIENT APP PREVIEW</span><h3>Before your visit</h3><p id="instructionsPreview"></p><small>Preview only · Patient app delivery will use the shared backend.</small></section>
      <div class="form-actions"><button class="button primary" type="submit">Save patient instructions</button></div></form>`;
    const field = $('#instructionsForm textarea');
    const updatePreview = () => { $('#instructionsPreview').textContent = field.value.trim() || 'No extra instructions. This section will be hidden in the patient app.'; };
    field.addEventListener('input', updatePreview);
    updatePreview();
    $('#instructionsForm').addEventListener('submit', async event => {
      event.preventDefault();
      if (!requireManager()) return;
      const button = event.currentTarget.querySelector('button');
      try {
        setBusy(button, true, 'Saving…');
        await partnerService.updateFacility({ instructions: field.value.trim() });
        state.workspace = await partnerService.getWorkspace();
        if (state.role === 'manager' && state.view === 'facility' && state.facilityTab === 'instructions') renderFacility('instructions');
        showToast('Patient instructions saved in this demo.');
      } catch { showToast('Could not save instructions. Please try again.'); }
      finally { setBusy(button, false); }
    });
  }
  if (tab === 'rules') {
    content.innerHTML = `<div class="section-heading"><div><h2>Booking rules</h2><p>These rules define what the shared platform may promise to patients.</p></div></div><form id="rulesForm"><div class="form-grid"><div class="policy-card"><strong>Portal coverage</strong><p>This workspace shows only bookings created through the shared platform. Phone and walk-in appointments remain in the facility's normal system unless staff add them here.</p></div><div class="policy-card"><strong>Confirmation method</strong><p>Dr. Ayesha uses reserved capacity with instant confirmation. Dr. Nikhil reviews each request before it becomes confirmed.</p></div><label class="field"><span>Standard arrival buffer</span><select name="arrivalBuffer"><option value="10" ${facility.arrivalBuffer === '10' ? 'selected' : ''}>10 minutes before appointment</option><option value="15" ${facility.arrivalBuffer === '15' ? 'selected' : ''}>15 minutes before appointment</option></select></label><label class="field"><span>Request response target</span><select name="responseTarget"><option value="30" ${facility.responseTarget === '30' ? 'selected' : ''}>Within 30 minutes during operating hours</option><option value="60" ${facility.responseTarget === '60' ? 'selected' : ''}>Within 1 hour during operating hours</option></select></label><label class="field full-width"><span>Change policy shown to patients</span><textarea name="changePolicy">${escapeHtml(facility.changePolicy)}</textarea></label></div><div class="form-actions"><button class="button primary" type="submit">Save booking rules</button></div></form>`;
    $('#rulesForm').addEventListener('submit', saveRules);
  }
  if (tab === 'team') {
    content.innerHTML = `<div class="section-heading"><div><h2>Team access</h2><p>Keep operational access small and assign one responsible backup.</p></div><button class="button primary" id="inviteTeamButton">Invite team member</button></div><div class="settings-list">${state.workspace.team.map((member, index) => `<div class="settings-row"><span class="settings-icon">${String(index + 1).padStart(2, '0')}</span><span><strong>${escapeHtml(member.name)}</strong><span>${escapeHtml(member.role)} · ${escapeHtml(member.scope)}</span></span><span class="state-pill ${member.state === 'Active' ? 'arrived' : 'requested'}">${escapeHtml(member.state)}</span></div>`).join('')}</div><div class="policy-card" style="margin-top:16px"><strong>Operational responsibility</strong><p>Primary: ${escapeHtml(facility.primaryContact)} · Backup: ${escapeHtml(facility.backupContact)}. These contacts own incoming requests and unresolved booking changes.</p></div>`;
    $('#inviteTeamButton').addEventListener('click', showInviteTeam);
  }
}

async function saveProfile(event) {
  event.preventDefault();
  if (!requireManager()) return;
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  try {
    setBusy(button, true, 'Saving…');
    await partnerService.updateFacility(values);
    state.workspace = await partnerService.getWorkspace();
    renderFacility('profile');
    showToast('Public profile saved.');
  } finally {
    setBusy(button, false);
  }
}

async function saveRules(event) {
  event.preventDefault();
  if (!requireManager()) return;
  const button = event.currentTarget.querySelector('button[type="submit"]');
  try {
    setBusy(button, true, 'Saving…');
    await partnerService.updateFacility(Object.fromEntries(new FormData(event.currentTarget).entries()));
    state.workspace = await partnerService.getWorkspace();
    renderFacility('rules');
    showToast('Booking rules saved.');
  } finally {
    setBusy(button, false);
  }
}

async function toggleProvider(id) {
  if (!requireManager()) return;
  const provider = state.workspace.providers.find(item => item.id === id);
  await partnerService.updateProvider(id, { active: !provider.active });
  state.workspace = await partnerService.getWorkspace();
  populateProviderControls();
  renderFacility('providers');
  showToast(`${provider.name} ${provider.active ? 'removed from' : 'added to'} public booking.`);
}

function showView(view) {
  if (view === 'facility' && !requireManager()) return;
  state.view = view;
  $$('.view').forEach(section => section.classList.toggle('active', section.id === `${view}View`));
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#sidebar').classList.remove('open');
  $('#mobileMenu').setAttribute('aria-expanded', 'false');
  if (view === 'availability') renderWeek();
  if (view === 'facility') renderFacility();
}

function showAddBooking() {
  state.dialogAction = { type: 'add-booking' };
  $('#dialogEyebrow').textContent = 'ADD TO TODAY';
  $('#dialogTitle').textContent = 'Add a phone or walk-in booking';
  $('#dialogBody').innerHTML = `<p class="dialog-copy">Use this only when the facility has chosen to record phone or walk-in appointments here.</p><div class="form-grid"><label class="field"><span>Patient name *</span><input name="patient" required></label><label class="field"><span>Patient ID</span><input name="patientId" placeholder="PT-00000"></label><label class="field"><span>Contact</span><input name="phone"></label><label class="field"><span>Date *</span><input type="date" name="date" value="2026-11-01" required></label><label class="field"><span>Time *</span><input type="time" name="time" value="15:00" required></label><label class="field"><span>Doctor *</span><select name="provider">${state.workspace.providers.filter(provider => provider.active).map(provider => `<option>${escapeHtml(provider.name)}</option>`).join('')}</select></label><label class="field"><span>Visit type *</span><select name="type"><option>General consultation</option><option>Follow-up</option><option>Orthopaedic consultation</option></select></label><label class="field"><span>Source *</span><select name="source"><option>Phone</option><option>Walk-in</option></select></label><label class="field"><span>Arrival</span><span style="display:flex;align-items:center;gap:8px;font-weight:500"><input style="width:auto" type="checkbox" name="arrived"> Patient is already here</span></label><label class="field full-width"><span>Reason for visit</span><textarea name="note"></textarea></label></div>`;
  $('#dialogConfirmButton').textContent = 'Add booking';
  $('#actionDialog').showModal();
}

function showAddSession() {
  if (!requireManager()) return;
  state.dialogAction = { type: 'add-session' };
  $('#dialogEyebrow').textContent = 'ADD PLATFORM CAPACITY';
  $('#dialogTitle').textContent = 'Add a bookable session';
  $('#dialogBody').innerHTML = `<p class="dialog-copy">Add only the capacity the shared platform is allowed to offer. This does not replace the facility's main calendar.</p><div class="form-grid"><label class="field"><span>Doctor *</span><select name="provider">${state.workspace.providers.filter(provider => provider.active).map(provider => `<option>${escapeHtml(provider.name)}</option>`).join('')}</select></label><label class="field"><span>Date *</span><input type="date" name="date" value="2026-11-09" required></label><label class="field"><span>Start time *</span><input type="time" name="start" value="09:00" required></label><label class="field"><span>End time *</span><input type="time" name="end" value="13:00" required></label><label class="field"><span>Platform capacity *</span><input type="number" name="capacity" value="6" min="1" max="30" required></label></div>`;
  $('#dialogConfirmButton').textContent = 'Add session';
  $('#actionDialog').showModal();
}

function showAddProvider() {
  if (!requireManager()) return;
  state.dialogAction = { type: 'add-provider' };
  $('#dialogEyebrow').textContent = 'BOOKABLE PROVIDER';
  $('#dialogTitle').textContent = 'Add a doctor';
  $('#dialogBody').innerHTML = `<p class="dialog-copy">This creates a bookable doctor profile. It does not create a portal login.</p><div class="form-grid"><label class="field"><span>Name *</span><input name="name" placeholder="Dr. Full name" required></label><label class="field"><span>Speciality *</span><input name="speciality" placeholder="General medicine" required></label><label class="field full-width"><span>Booking method *</span><select name="booking"><option>Request and confirm</option><option>Instant booking</option></select></label></div>`;
  $('#dialogConfirmButton').textContent = 'Add doctor';
  $('#actionDialog').showModal();
}

function showInviteTeam() {
  if (!requireManager()) return;
  state.dialogAction = { type: 'invite-team' };
  $('#dialogEyebrow').textContent = 'TEAM ACCESS';
  $('#dialogTitle').textContent = 'Invite a team member';
  $('#dialogBody').innerHTML = `<p class="dialog-copy">Invite only staff who operate shared-platform bookings. Doctor profiles do not need portal access.</p><div class="form-grid"><label class="field"><span>Name *</span><input name="name" required></label><label class="field"><span>Work email *</span><input type="email" name="email" required></label><label class="field"><span>Role *</span><select name="role"><option>Booking operator</option><option>Owner / manager</option><option>Read only</option></select></label><label class="field"><span>Scope *</span><select name="scope"><option>Indiranagar branch</option><option>All branches</option></select></label></div>`;
  $('#dialogConfirmButton').textContent = 'Prepare invitation';
  $('#actionDialog').showModal();
}

function openSupport() {
  $('#supportPanel').classList.add('open');
  $('#supportPanel').setAttribute('aria-hidden', 'false');
  $('#drawerBackdrop').classList.add('show');
}

function closeSupport() {
  $('#supportPanel').classList.remove('open');
  $('#supportPanel').setAttribute('aria-hidden', 'true');
  if (!$('#bookingDrawer').classList.contains('open')) $('#drawerBackdrop').classList.remove('show');
}

function showSupportRequest(category = 'General support') {
  closeSupport();
  state.dialogAction = { type: 'support' };
  const categories = ['General support', 'Booking issue', 'Availability question', 'Account access'];
  $('#dialogEyebrow').textContent = 'PARTNER SUPPORT';
  $('#dialogTitle').textContent = 'Create a support request';
  $('#dialogBody').innerHTML = `<p class="dialog-copy">Add the operational context support needs to resolve this without asking you for the same details again.</p><div class="form-grid"><label class="field"><span>Category *</span><select name="category">${categories.map(item => `<option ${item === category ? 'selected' : ''}>${item}</option>`).join('')}</select></label><label class="field"><span>Booking number</span><input name="bookingReference" placeholder="APT-104"></label><label class="field full-width"><span>What happened? *</span><textarea name="description" required placeholder="Describe the action, expected result and what is blocking the team."></textarea></label></div>`;
  $('#dialogConfirmButton').textContent = 'Submit request';
  $('#actionDialog').showModal();
}

function bindEvents() {
  $('#demoRole').addEventListener('change', event => changeRole(event.target.value));
  $$('.nav-item').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
  $$('[data-booking-tab]').forEach(button => button.addEventListener('click', () => setBookingTab(button.dataset.bookingTab)));
  ['bookingSearch', 'providerFilter', 'statusFilter'].forEach(id => $(`#${id}`).addEventListener(id === 'bookingSearch' ? 'input' : 'change', renderBookings));
  $('#clearFiltersButton').addEventListener('click', () => { $('#bookingSearch').value = ''; $('#providerFilter').value = 'all'; $('#statusFilter').value = 'all'; renderBookings(); });
  $('#closeDrawerButton').addEventListener('click', closeDrawer);
  $('#drawerBackdrop').addEventListener('click', () => { closeDrawer(); closeSupport(); });
  $('#actionForm').addEventListener('submit', submitDialog);
  $('#editCapacityButton').addEventListener('click', () => openSessionDialog('capacity'));
  $('#closeSessionButton').addEventListener('click', () => openSessionDialog('close'));
  $('#availabilityProvider').addEventListener('change', async event => { state.sessions = await partnerService.listSessions(event.target.value); state.selectedSessionId = state.sessions[0]?.id; renderWeek(); });
  $$('.facility-tab').forEach(button => button.addEventListener('click', () => renderFacility(button.dataset.facilityTab)));
  $('#addBookingButton').addEventListener('click', showAddBooking);
  $('#addSessionButton').addEventListener('click', showAddSession);
  $('#helpButton').addEventListener('click', openSupport);
  $('#closeSupportButton').addEventListener('click', closeSupport);
  $$('.support-option[data-support-category]').forEach(button => button.addEventListener('click', () => showSupportRequest(button.dataset.supportCategory)));
  $('#createSupportButton').addEventListener('click', () => showSupportRequest());
  $('#notificationButton').addEventListener('click', () => { showView('bookings'); setBookingTab('attention'); });
  $('#workspaceButton').addEventListener('click', () => { const menu = $('#workspaceMenu'); const open = menu.classList.toggle('open'); $('#workspaceButton').setAttribute('aria-expanded', String(open)); });
  $('#mobileMenu').addEventListener('click', () => { const sidebar = $('#sidebar'); const open = sidebar.classList.toggle('open'); $('#mobileMenu').setAttribute('aria-expanded', String(open)); });
  $('#resetDemoButton').addEventListener('click', async () => { partnerService.reset(); await loadData(); showView('bookings'); showToast('Demo data restored.'); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeDrawer(); closeSupport(); $('#workspaceMenu').classList.remove('open'); } });
}

async function loadData() {
  const [workspace, bookings, sessions] = await Promise.all([
    partnerService.getWorkspace(),
    partnerService.listBookings(),
    partnerService.listSessions('Dr. Ayesha Khan')
  ]);
  state.workspace = workspace;
  state.bookings = bookings;
  state.sessions = sessions;
  populateProviderControls();
  renderBookings();
  renderWeek();
  renderFacility();
  applyRole();
}

bindEvents();
loadData().catch(() => showToast('Demo data could not be loaded. Refresh to try again.'));
