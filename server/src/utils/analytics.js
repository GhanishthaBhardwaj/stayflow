const Booking = require('../models/Booking');

const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const monthWindow = () => {
  const now = new Date();
  return Array.from({ length: 10 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6 + i, 1));
    return { key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`, label: names[d.getUTCMonth()], start: d, current: i === 6 };
  });
};

const revenueByMonth = async (match = {}) => {
  const months = monthWindow();
  const rows = await Booking.aggregate([
    { $match: { ...match, paymentStatus: 'paid', status: { $in: ['confirmed', 'completed'] }, startDate: { $gte: months[0].start } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$startDate' } }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
  ]);
  const byKey = Object.fromEntries(rows.map((r) => [r._id, r]));
  return months.map((m) => ({ month: m.key, label: m.label, current: m.current, revenue: byKey[m.key]?.revenue || 0, bookings: byKey[m.key]?.bookings || 0 }));
};

const statusCounts = async (match = {}) => {
  const rows = await Booking.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
  const byStatus = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  return ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((status) => ({ status, count: byStatus[status] || 0 }));
};

module.exports = { revenueByMonth, statusCounts };
