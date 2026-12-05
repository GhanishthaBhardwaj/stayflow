const express = require('express');
const trip = require('../controllers/tripController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listTripsSchema,
  createTripSchema,
  updateTripSchema,
  addItemSchema,
  updateItemSchema,
  moveItemSchema,
} = require('../validators/trip');

const router = express.Router();

router.use(protect, authorize('traveller'));

router.get('/', validate(listTripsSchema), trip.list);
router.post('/', validate(createTripSchema), trip.create);
router.get('/:id', trip.getOne);
router.put('/:id', validate(updateTripSchema), trip.update);
router.delete('/:id', trip.remove);
router.post('/:id/items', validate(addItemSchema), trip.addItem);
router.put('/:id/items/:itemId', validate(updateItemSchema), trip.updateItem);
router.delete('/:id/items/:itemId', trip.removeItem);
router.patch('/:id/items/:itemId/move', validate(moveItemSchema), trip.moveItem);

module.exports = router;
