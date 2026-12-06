const { z } = require('zod');

const empty = z.object({}).passthrough();
const types = ['stay', 'tour', 'activity'];
const statuses = ['draft', 'published', 'paused'];

const packageBody = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  type: z.enum(types, { message: 'Type must be stay, tour or activity' }),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(3000),
  price: z.number({ message: 'Price must be a number' }).min(1, 'Price must be at least 1'),
  inclusions: z.array(z.string().trim().min(1)).max(20).default([]),
  capacity: z.number({ message: 'Capacity must be a number' }).int().min(1, 'Capacity must be at least 1'),
  durationDays: z.number().int().min(1).max(60).default(1),
  amenities: z.array(z.string().trim().min(1)).max(20).default([]),
  instantBooking: z.boolean().default(false),
  freeCancellation: z.boolean().default(false),
  cleaningFee: z.number().min(0).default(0),
  imageUrls: z.array(z.string().trim().url('Each image must be a valid URL')).max(10).default([]),
  destination: z.string().min(1, 'Destination is required'),
  status: z.enum(statuses).optional(),
});

const idParams = z.object({ id: z.string().min(1) });

const listPackagesSchema = z.object({
  body: empty,
  params: empty,
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
      search: z.string().optional(),
      sort: z.enum(['recommended', 'price_asc', 'price_desc', 'rating', 'newest']).optional(),
      type: z.enum(types, { message: 'Type must be stay, tour or activity' }).optional(),
      destination: z.string().optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      guests: z.coerce.number().int().min(1).optional(),
      minRating: z.coerce.number().min(0).max(5).optional(),
      status: z.enum([...statuses, 'all']).optional(),
      amenities: z.string().optional(),
      instantBooking: z.enum(['true', 'false']).optional(),
      freeCancellation: z.enum(['true', 'false']).optional(),
    })
    .passthrough(),
});

const createPackageSchema = z.object({ body: packageBody, params: empty, query: empty });
const updatePackageSchema = z.object({ body: packageBody, params: idParams, query: empty });
const packageStatusSchema = z.object({
  body: z.object({ status: z.enum(statuses, { message: 'Status must be draft, published or paused' }) }),
  params: idParams,
  query: empty,
});

module.exports = { listPackagesSchema, createPackageSchema, updatePackageSchema, packageStatusSchema };
