const { z } = require('zod');

const empty = z.object({}).passthrough();
const categories = ['beach', 'mountain', 'heritage', 'city', 'adventure'];

const destinationBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  country: z.string().trim().min(2).max(60).default('India'),
  state: z.string().trim().min(2, 'State is required').max(60),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(2000),
  category: z.enum(categories, { message: 'Pick a valid category' }),
  bestTimeToVisit: z.string().trim().min(3, 'Best time to visit is required').max(120),
  location: z
    .object({
      lat: z.number({ message: 'Latitude must be a number' }).min(-90).max(90),
      lng: z.number({ message: 'Longitude must be a number' }).min(-180).max(180),
    })
    .optional(),
  imageUrls: z.array(z.string().trim().url('Each image must be a valid URL')).max(10).default([]),
  isActive: z.boolean().optional(),
});

const idParams = z.object({ id: z.string().min(1) });

const listDestinationsSchema = z.object({
  body: empty,
  params: empty,
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
      search: z.string().optional(),
      sort: z.enum(['name', 'newest']).optional(),
      category: z.enum(categories, { message: 'Pick a valid category' }).optional(),
    })
    .passthrough(),
});

const createDestinationSchema = z.object({ body: destinationBody, params: empty, query: empty });
const updateDestinationSchema = z.object({ body: destinationBody, params: idParams, query: empty });

module.exports = { listDestinationsSchema, createDestinationSchema, updateDestinationSchema };
