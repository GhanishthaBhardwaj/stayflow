const { z } = require('zod');

const empty = z.object({}).passthrough();
const idParams = z.object({ id: z.string().min(1) });
const paging = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  search: z.string().optional(),
};

const listUsersSchema = z.object({
  body: empty,
  params: empty,
  query: z.object({ ...paging, role: z.enum(['traveller', 'provider', 'admin'], { message: 'Unknown role' }).optional() }).passthrough(),
});

const userStatusSchema = z.object({
  body: z.object({ isActive: z.boolean({ message: 'isActive must be true or false' }) }),
  params: idParams,
  query: empty,
});

const listBookingsSchema = z.object({
  body: empty,
  params: empty,
  query: z
    .object({ ...paging, status: z.enum(['pending', 'confirmed', 'rejected', 'cancelled', 'completed'], { message: 'Unknown status' }).optional() })
    .passthrough(),
});

const listReviewsSchema = z.object({ body: empty, params: empty, query: z.object(paging).passthrough() });

const hideReviewSchema = z.object({
  body: z.object({ isHidden: z.boolean().default(true) }),
  params: idParams,
  query: empty,
});

module.exports = { listUsersSchema, userStatusSchema, listBookingsSchema, listReviewsSchema, hideReviewSchema };
