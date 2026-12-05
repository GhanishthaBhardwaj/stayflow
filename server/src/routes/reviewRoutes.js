const express = require('express');
const review = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createReviewSchema, deleteReviewSchema } = require('../validators/review');

const router = express.Router();

router.post('/', protect, authorize('traveller'), validate(createReviewSchema), review.create);
router.delete('/:id', protect, validate(deleteReviewSchema), review.remove);

module.exports = router;
