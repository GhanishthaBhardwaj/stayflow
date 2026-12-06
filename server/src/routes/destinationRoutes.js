const express = require('express');
const destination = require('../controllers/destinationController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listDestinationsSchema,
  createDestinationSchema,
  updateDestinationSchema,
} = require('../validators/destination');

const router = express.Router();

router.get('/', optionalAuth, validate(listDestinationsSchema), destination.list);
router.get('/:slug/weather', destination.weather);
router.get('/:slug', optionalAuth, destination.getOne);
router.post('/', protect, authorize('admin'), validate(createDestinationSchema), destination.create);
router.put('/:id', protect, authorize('admin'), validate(updateDestinationSchema), destination.update);
router.delete('/:id', protect, authorize('admin'), destination.remove);

module.exports = router;
