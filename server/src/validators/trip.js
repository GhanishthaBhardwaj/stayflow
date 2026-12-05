const { z } = require('zod');

const empty = z.object({}).passthrough();
const idParams = z.object({ id: z.string().min(1) });
const itemParams = z.object({ id: z.string().min(1), itemId: z.string().min(1) });

const tripBody = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(80),
  destination: z.string().min(1, 'Destination is required'),
  startDate: z.coerce.date({ message: 'Start date is required' }),
  endDate: z.coerce.date({ message: 'End date is required' }),
  travellersCount: z.number({ message: 'Travellers must be a number' }).int().min(1, 'At least 1 traveller').max(50).default(1),
  notes: z.string().trim().max(1000).optional(),
}).refine((body) => body.endDate > body.startDate, { message: 'End date must be after start date', path: ['endDate'] })
  .refine((body) => (body.endDate - body.startDate) / 86400000 < 30, { message: 'A trip can be at most 30 days', path: ['endDate'] });

const itemBody = z.object({
  dayNumber: z.number({ message: 'Day is required' }).int().min(1, 'Day must be 1 or more'),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
  time: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must look like 09:30').optional().or(z.literal('')),
  location: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

const listTripsSchema = z.object({
  body: empty,
  params: empty,
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
    })
    .passthrough(),
});

const createTripSchema = z.object({ body: tripBody, params: empty, query: empty });
const updateTripSchema = z.object({ body: tripBody, params: idParams, query: empty });
const addItemSchema = z.object({ body: itemBody, params: idParams, query: empty });
const updateItemSchema = z.object({ body: itemBody, params: itemParams, query: empty });
const moveItemSchema = z.object({
  body: z.object({ direction: z.enum(['up', 'down'], { message: 'Direction must be up or down' }) }),
  params: itemParams,
  query: empty,
});

module.exports = { listTripsSchema, createTripSchema, updateTripSchema, addItemSchema, updateItemSchema, moveItemSchema };
