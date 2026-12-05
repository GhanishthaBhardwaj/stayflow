export const formatPrice = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`;

export const typeLabel = { stay: 'Stay', tour: 'Tour', activity: 'Activity' };

export const typePlural = { stay: 'Stays', tour: 'Tours', activity: 'Activities' };

export const categoryLabel = {
  beach: 'Beach',
  mountain: 'Mountains',
  heritage: 'Heritage',
  city: 'City',
  adventure: 'Adventure',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const shortBestTime = (text) => {
  let out = text;
  FULL.forEach((m, i) => {
    out = out.replace(new RegExp(m, 'g'), MONTHS[i]);
  });
  return out;
};

export const localDate = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatRange = (startIso, endIso) => {
  const start = localDate(startIso);
  const end = localDate(endIso);
  const day = (d) => d.getDate();
  const month = (d) => MONTHS[d.getMonth()];
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${day(start)} – ${day(end)} ${month(end)} ${end.getFullYear()}`;
  }
  return `${day(start)} ${month(start)} – ${day(end)} ${month(end)} ${end.getFullYear()}`;
};

export const shortDate = (iso) => {
  const d = localDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const longDate = (iso) => {
  const d = localDate(iso);
  return `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]}, ${d.getDate()} ${FULL[d.getMonth()]}`;
};

export const tripStatus = (trip) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (today < localDate(trip.startDate)) return { label: 'Planning', tone: 'muted' };
  if (today > localDate(trip.endDate)) return { label: 'Past', tone: 'muted' };
  return { label: 'In progress', tone: 'ok' };
};

export const statusTone = { pending: 'warn', confirmed: 'ok', rejected: 'no', cancelled: 'no', completed: 'muted' };

export const paymentTone = { paid: 'ok', unpaid: 'warn', failed: 'no', refunded: 'muted' };

export const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const pad = (n) => String(n).padStart(2, '0');

export const toInputDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const addDays = (iso, days) => {
  const d = localDate(iso);
  d.setDate(d.getDate() + days);
  return toInputDate(d);
};

export const nightsBetween = (startIso, endIso) =>
  Math.round((localDate(endIso) - localDate(startIso)) / 86400000);

export const endDateFor = (pkg, startIso) =>
  pkg.type === 'stay' ? null : addDays(startIso, pkg.durationDays - 1);

export const priceBreakdown = (pkg, startIso, endIso, guests) => {
  if (pkg.type === 'stay') {
    const nights = nightsBetween(startIso, endIso);
    return { label: `${formatPrice(pkg.price)} × ${nights} ${nights === 1 ? 'night' : 'nights'}`, total: pkg.price * nights };
  }
  return { label: `${formatPrice(pkg.price)} × ${guests} ${guests === 1 ? 'guest' : 'guests'}`, total: pkg.price * guests };
};

export const dateSpan = (startIso, endIso) => {
  if (String(startIso).slice(0, 10) !== String(endIso).slice(0, 10)) return formatRange(startIso, endIso);
  const d = localDate(startIso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const hasEnded = (endIso) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today > localDate(endIso);
};

export const hasStarted = (startIso) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today >= localDate(startIso);
};
