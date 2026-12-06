const express = require('express');
const pkg = require('../controllers/packageController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listPackagesSchema,
  createPackageSchema,
  updatePackageSchema,
  packageStatusSchema,
} = require('../validators/package');

const router = express.Router();

router.get('/', optionalAuth, validate(listPackagesSchema), pkg.list);
router.get('/mine', protect, authorize('provider'), pkg.mine);
router.get('/recommended', protect, authorize('traveller'), pkg.recommended);
router.get('/:id/availability', pkg.availability);
router.get('/:id/quote', pkg.quote);
router.get('/:id/booked-dates', pkg.bookedDates);
router.get('/:id', optionalAuth, pkg.getOne);
router.post('/', protect, authorize('provider'), validate(createPackageSchema), pkg.create);
router.put('/:id', protect, authorize('provider', 'admin'), validate(updatePackageSchema), pkg.update);
router.delete('/:id', protect, authorize('provider', 'admin'), pkg.remove);
router.patch('/:id/status', protect, authorize('provider', 'admin'), validate(packageStatusSchema), pkg.setStatus);

module.exports = router;
