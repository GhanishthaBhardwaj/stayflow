const express = require('express');
const wishlist = require('../controllers/wishlistController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { addWishlistSchema, removeWishlistSchema } = require('../validators/wishlist');

const router = express.Router();

router.use(protect, authorize('traveller'));
router.get('/', wishlist.list);
router.post('/', validate(addWishlistSchema), wishlist.add);
router.delete('/:id', validate(removeWishlistSchema), wishlist.remove);

module.exports = router;
