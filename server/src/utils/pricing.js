const env = require('../config/env');

const rupees = (n) => Math.round(n);

const discountFor = (coupon, base) => {
  if (!coupon) return 0;
  if (coupon.type === 'flat') return Math.min(coupon.value, base);
  const off = rupees((base * coupon.value) / 100);
  return coupon.maxDiscount ? Math.min(off, coupon.maxDiscount) : off;
};

const priceBreakdown = ({ base, cleaningFee = 0, coupon = null }) => {
  const serviceFee = rupees((base * env.serviceFeePercent) / 100);
  const gst = rupees(((base + cleaningFee + serviceFee) * env.gstPercent) / 100);
  const discount = discountFor(coupon, base);
  const totalAmount = base + cleaningFee + serviceFee + gst - discount;
  return {
    baseAmount: base,
    cleaningFee,
    serviceFee,
    gst,
    gstPercent: env.gstPercent,
    couponCode: coupon ? coupon.code : undefined,
    discount,
    totalAmount,
  };
};

module.exports = { priceBreakdown, discountFor };
