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
