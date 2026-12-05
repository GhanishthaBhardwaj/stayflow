const { z } = require('zod');

const empty = z.object({}).passthrough();
const idParams = z.object({ id: z.string().min(1) });

const createReviewSchema = z.object({
  body: z.object({
    booking: z.string().min(1, 'Booking is required'),
    rating: z.number({ message: 'Rating must be a number' }).int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
    comment: z.string().trim().max(1000, 'Comment is too long').default(''),
  }),
  params: empty,
  query: empty,
});

const deleteReviewSchema = z.object({ body: empty, params: idParams, query: empty });

module.exports = { createReviewSchema, deleteReviewSchema };
