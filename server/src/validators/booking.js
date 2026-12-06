const { z } = require('zod');

const empty = z.object({}).passthrough();
const idParams = z.object({ id: z.string().min(1) });
const statuses = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

const createBookingSchema = z.object({
  body: z.object({
    package: z.string().min(1, 'Package is required'),
    startDate: z.coerce.date({ message: 'Start date is required' }),
    endDate: z.coerce.date({ message: 'End date is required' }),
    guests: z.number({ message: 'Guests must be a number' }).int().min(1, 'At least 1 guest'),
    specialRequests: z.string().trim().max(300, 'Special requests can be at most 300 characters').optional(),
    couponCode: z.string().trim().max(30).optional(),
  }),
  params: empty,
  query: empty,
});

const listBookingsSchema = z.object({
  body: empty,
  params: empty,
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
      status: z.enum(statuses, { message: 'Unknown status' }).optional(),
    })
    .passthrough(),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['confirmed', 'rejected', 'completed'], { message: 'Invalid status change' }),
    reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(300).optional(),
  }),
  params: idParams,
  query: empty,
});

const cancelBookingSchema = z.object({
  body: z.object({ reason: z.string().trim().max(300).optional() }),
  params: idParams,
  query: empty,
});

const createOrderSchema = z.object({
  body: z.object({ bookingId: z.string().min(1, 'Booking is required') }),
  params: empty,
  query: empty,
});

const verifyPaymentSchema = z.object({
  body: z
    .object({
      bookingId: z.string().min(1, 'Booking is required'),
      failed: z.boolean().optional(),
      mock: z.boolean().optional(),
      razorpay_order_id: z.string().optional(),
      razorpay_payment_id: z.string().optional(),
      razorpay_signature: z.string().optional(),
    })
    .refine((b) => b.failed || b.mock || (b.razorpay_order_id && b.razorpay_payment_id && b.razorpay_signature), {
      message: 'Payment details are missing',
    }),
  params: empty,
  query: empty,
});

module.exports = {
  createBookingSchema,
  listBookingsSchema,
  updateStatusSchema,
  cancelBookingSchema,
  createOrderSchema,
  verifyPaymentSchema,
};
