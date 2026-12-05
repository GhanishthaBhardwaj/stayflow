const { z } = require('zod');

const empty = z.object({}).passthrough();

const addWishlistSchema = z.object({
  body: z.object({
    itemType: z.enum(['package', 'destination'], { message: 'Item type must be package or destination' }),
    item: z.string().min(1, 'Item is required'),
  }),
  params: empty,
  query: empty,
});

const removeWishlistSchema = z.object({ body: empty, params: z.object({ id: z.string().min(1) }), query: empty });

module.exports = { addWishlistSchema, removeWishlistSchema };
