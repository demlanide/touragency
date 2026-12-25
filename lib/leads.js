// Turns what the browser sent into what we store. Nothing here touches the database.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null);

export const TRIPS = ['big', 'canyon', 'songkul', 'horses', 'cities', 'pamir', 'fire', 'dusk', 'own'];

// Returns { doc } or { error } with a message for the person filling in the form.
export function buildLeadDoc(input, userAgent = '') {
  const body = input && typeof input === 'object' ? input : {};
  const name = str(body.name, 120), email = str(body.email), phone = str(body.phone, 60);
  if (!name || (!email && !phone)) return { error: 'Please give a name and an email or phone.' };
  if (email && !EMAIL_RE.test(email)) return { error: 'Check the email: it should look like name@example.com.' };
  return {
    doc: {
      name, email, phone,
      dates: str(body.dates, 60), tour: str(body.tour), notes: str(body.notes, 2000),
      source: str(body.source, 40) || 'website',
      tourId: TRIPS.includes(body.tourId) ? body.tourId : '',
      route: str(body.route, 600), days: int(body.days, 0, 60), price: int(body.price, 0, 50000),
      adults: int(body.adults, 0, 20), children: int(body.children, 0, 20), yarn: int(body.yarn, 0, 10),
      userAgent: str(userAgent, 300), createdAt: new Date(),
    },
  };
}

// An anonymous tick: "someone opened this trip today". One small document per day, kind and trip.
export function buildTick(input, now = new Date()) {
  const { type, tour = '' } = input && typeof input === 'object' ? input : {};
  if (type === 'visit') return { day: now.toISOString().slice(0, 10), type, tour: '' };
  if (type === 'open' && TRIPS.includes(tour)) return { day: now.toISOString().slice(0, 10), type, tour };
  return null;
}
