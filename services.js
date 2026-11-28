const STORAGE_KEY = 'partner-portal-demo-v1';

const seed = {
  facility: {
    id: 'fac_cityline',
    name: 'Cityline Health Centre',
    branch: 'Indiranagar branch',
    address: '12, 2nd Main Road, Indiranagar, Bengaluru',
    phone: '+91 80 4567 8900',
    email: 'appointments@cityline.example.test',
    instructions: 'Please arrive 10 minutes early and bring previous reports or vaccination records.',
    mode: 'platform-only',
    confirmation: 'instant',
    arrivalBuffer: '10',
    responseTarget: '30',
    changePolicy: 'Facility changes will be communicated through the shared platform. An alternative appointment remains pending until you accept it.',
    primaryContact: 'Riya Sharma',
    backupContact: 'Dr. Ayesha Khan'
  },
  providers: [
    { id: 'pro_ayesha', name: 'Dr. Ayesha Khan', speciality: 'General medicine', active: true, booking: 'Instant booking' },
    { id: 'pro_nikhil', name: 'Dr. Nikhil Verma', speciality: 'Orthopaedics', active: true, booking: 'Request and confirm' }
  ],
  team: [
    { id: 'usr_riya', name: 'Riya Sharma', role: 'Booking operator', scope: 'Indiranagar branch', state: 'Active' },
    { id: 'usr_ayesha', name: 'Dr. Ayesha Khan', role: 'Owner / manager', scope: 'All branches', state: 'Active' },
    { id: 'usr_arun', name: 'Arun Mehta', role: 'Booking operator', scope: 'Indiranagar branch', state: 'Invited' }
  ],
  bookings: [
    { id: 'bk_104', reference: 'APT-104', date: '2026-11-01', time: '10:30 AM', patient: 'Meera Shah', patientId: 'PT-20418', phone: '+91 98••• 4102', provider: 'Dr. Ayesha Khan', type: 'General consultation', state: 'requested', arrival: 'not-recorded', source: 'Patient app', issue: 'Awaiting confirmation', note: 'Recurring headache for three days', version: 1, history: [{ at: '9:42 AM', label: 'Booking requested through patient app', actor: 'Meera Shah' }] },
    { id: 'bk_105', reference: 'APT-105', date: '2026-11-01', time: '11:15 AM', patient: 'Kabir Rao', patientId: 'PT-19872', phone: '+91 99••• 1281', provider: 'Dr. Ayesha Khan', type: 'General consultation', state: 'confirmed', arrival: 'not-recorded', source: 'Patient app', issue: null, note: 'Fever and fatigue', version: 2, history: [{ at: 'Yesterday', label: 'Booking confirmed', actor: 'Riya Sharma' }, { at: 'Yesterday', label: 'Booking requested through patient app', actor: 'Kabir Rao' }] },
    { id: 'bk_106', reference: 'APT-106', date: '2026-11-01', time: '12:00 PM', patient: 'Nisha Patel', patientId: 'PT-22104', phone: '+91 97••• 8820', provider: 'Dr. Nikhil Verma', type: 'Follow-up', state: 'change-pending', arrival: 'not-recorded', source: 'Patient app', issue: 'Alternative time awaiting patient response', note: 'Post-procedure review', version: 3, history: [{ at: '8:55 AM', label: 'Alternative offered: 4 November, 4:30 PM', actor: 'Riya Sharma' }, { at: 'Yesterday', label: 'Booking confirmed', actor: 'Dr. Nikhil Verma' }] },
    { id: 'bk_107', reference: 'APT-107', date: '2026-11-01', time: '2:00 PM', patient: 'Aman Singh', patientId: 'PT-18462', phone: '+91 96••• 6411', provider: 'Dr. Ayesha Khan', type: 'General consultation', state: 'confirmed', arrival: 'arrived', arrivedAt: '1:48 PM', source: 'Patient app', issue: null, note: 'Persistent cough', version: 4, history: [{ at: '1:48 PM', label: 'Arrival recorded', actor: 'Riya Sharma' }, { at: 'Yesterday', label: 'Booking confirmed', actor: 'System' }] },
    { id: 'bk_108', reference: 'APT-108', date: '2026-11-02', time: '9:30 AM', patient: 'Ishita Bose', patientId: 'PT-23071', phone: '+91 95••• 7170', provider: 'Dr. Ayesha Khan', type: 'General consultation', state: 'confirmed', arrival: 'not-recorded', source: 'Patient app', issue: null, note: 'Seasonal allergy symptoms', version: 1, history: [{ at: '30 October', label: 'Booking confirmed', actor: 'System' }] },
    { id: 'bk_109', reference: 'APT-109', date: '2026-11-03', time: '5:15 PM', patient: 'Dev Malhotra', patientId: 'PT-21509', phone: '+91 94••• 9902', provider: 'Dr. Nikhil Verma', type: 'Orthopaedic consultation', state: 'requested', arrival: 'not-recorded', source: 'Patient app', issue: 'Awaiting confirmation', note: 'Recurring knee pain', version: 1, history: [{ at: 'Today, 8:10 AM', label: 'Booking requested through patient app', actor: 'Dev Malhotra' }] }
  ],
  sessions: [
    { id: 'ses_mon', date: '2026-11-02', day: 'Mon', label: '2 Nov', start: '9:00 AM', end: '1:00 PM', provider: 'Dr. Ayesha Khan', state: 'open', capacity: 8, confirmed: 5 },
    { id: 'ses_tue', date: '2026-11-03', day: 'Tue', label: '3 Nov', start: '2:00 PM', end: '6:00 PM', provider: 'Dr. Ayesha Khan', state: 'limited', capacity: 6, confirmed: 5 },
    { id: 'ses_wed', date: '2026-11-04', day: 'Wed', label: '4 Nov', start: '9:00 AM', end: '1:00 PM', provider: 'Dr. Ayesha Khan', state: 'closed', capacity: 8, confirmed: 3 },
    { id: 'ses_thu', date: '2026-11-05', day: 'Thu', label: '5 Nov', start: '9:00 AM', end: '1:00 PM', provider: 'Dr. Ayesha Khan', state: 'open', capacity: 8, confirmed: 2 },
    { id: 'ses_fri', date: '2026-11-06', day: 'Fri', label: '6 Nov', start: '3:00 PM', end: '7:00 PM', provider: 'Dr. Ayesha Khan', state: 'open', capacity: 6, confirmed: 1 },
    { id: 'ses_sat', date: '2026-11-07', day: 'Sat', label: '7 Nov', start: '10:00 AM', end: '2:00 PM', provider: 'Dr. Ayesha Khan', state: 'limited', capacity: 8, confirmed: 7 },
    { id: 'ses_sun', date: '2026-11-08', day: 'Sun', label: '8 Nov', start: '—', end: '', provider: 'Dr. Ayesha Khan', state: 'closed', capacity: 0, confirmed: 0 }
  ],
  supportRequests: []
};

const clone = value => JSON.parse(JSON.stringify(value));
const wait = (value, delay = 180) => new Promise(resolve => setTimeout(() => resolve(clone(value)), delay));

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : clone(seed);
  } catch {
    return clone(seed);
  }
}

let db = load();
const persist = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(db));

function bookingById(id) {
  const booking = db.bookings.find(item => item.id === id);
  if (!booking) throw new Error('Booking not found');
  return booking;
}

window.partnerService = {
  async getWorkspace() {
    return wait({ facility: db.facility, providers: db.providers, team: db.team });
  },
  async listBookings() {
    return wait(db.bookings);
  },
  async getBooking(id) {
    return wait(bookingById(id));
  },
  async confirmBooking(id) {
    const item = bookingById(id);
    item.state = 'confirmed';
    item.issue = null;
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: 'Booking confirmed', actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async declineBooking(id, reason) {
    const item = bookingById(id);
    item.state = 'declined';
    item.issue = null;
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: `Booking declined · ${reason}`, actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async recordArrival(id) {
    const item = bookingById(id);
    if (item.arrival === 'arrived') return wait(item);
    item.arrival = 'arrived';
    item.arrivedAt = 'Just now';
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: 'Arrival recorded', actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async finishVisit(id) {
    const item = bookingById(id);
    item.visitOutcome = 'finished';
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: 'Visit finished operationally', actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async cancelBooking(id, reason) {
    const item = bookingById(id);
    item.state = 'cancelled';
    item.issue = null;
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: `Booking cancelled · ${reason}`, actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async proposeAlternative(id, date, time, reason) {
    const item = bookingById(id);
    item.state = 'change-pending';
    item.issue = 'Alternative time awaiting patient response';
    item.version += 1;
    item.history.unshift({ at: 'Just now', label: `Alternative offered: ${date}, ${time} · ${reason}`, actor: 'Riya Sharma' });
    persist();
    return wait(item, 350);
  },
  async addBooking(payload) {
    const number = 110 + db.bookings.length;
    const item = {
      id: `bk_${number}`,
      reference: `APT-${number}`,
      date: payload.date,
      time: payload.time,
      patient: payload.patient,
      patientId: payload.patientId || 'ID not provided',
      phone: payload.phone || 'Not provided',
      provider: payload.provider,
      type: payload.type,
      state: 'confirmed',
      arrival: payload.arrived ? 'arrived' : 'not-recorded',
      arrivedAt: payload.arrived ? 'Just now' : undefined,
      source: payload.source,
      issue: null,
      note: payload.note || 'No visit note provided',
      version: 1,
      history: [{ at: 'Just now', label: `${payload.source} booking added`, actor: 'Riya Sharma' }]
    };
    db.bookings.push(item);
    persist();
    return wait(item, 350);
  },
  async listSessions(provider) {
    return wait(db.sessions.filter(item => !provider || item.provider === provider));
  },
  async addSession(payload) {
    const date = new Date(`${payload.date}T12:00:00`);
    const id = `ses_${Date.now()}`;
    const session = {
      id,
      date: payload.date,
      day: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      start: payload.start,
      end: payload.end,
      provider: payload.provider,
      state: 'open',
      capacity: Number(payload.capacity),
      confirmed: 0
    };
    db.sessions.push(session);
    persist();
    return wait(session, 350);
  },
  async updateSession(id, changes) {
    const session = db.sessions.find(item => item.id === id);
    if (!session) throw new Error('Session not found');
    Object.assign(session, changes);
    persist();
    return wait(session, 350);
  },
  async updateFacility(changes) {
    Object.assign(db.facility, changes);
    persist();
    return wait(db.facility, 350);
  },
  async updateProvider(id, changes) {
    const provider = db.providers.find(item => item.id === id);
    Object.assign(provider, changes);
    persist();
    return wait(provider, 250);
  },
  async addProvider(payload) {
    const provider = {
      id: `pro_${Date.now()}`,
      name: payload.name,
      speciality: payload.speciality,
      active: true,
      booking: payload.booking
    };
    db.providers.push(provider);
    persist();
    return wait(provider, 300);
  },
  async inviteTeamMember(payload) {
    const member = {
      id: `usr_${Date.now()}`,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      scope: payload.scope,
      state: 'Invited'
    };
    db.team.push(member);
    persist();
    return wait(member, 300);
  },
  async addSupportRequest(payload) {
    const request = {
      id: `sup_${Date.now()}`,
      category: payload.category,
      bookingReference: payload.bookingReference || null,
      description: payload.description,
      state: 'submitted',
      createdAt: new Date().toISOString()
    };
    db.supportRequests.push(request);
    persist();
    return wait(request, 300);
  },
  reset() {
    db = clone(seed);
    persist();
    return clone(db);
  }
};

// The future API adapter will implement the same methods as partnerService.
// UI code imports this contract rather than reading mock data directly.
