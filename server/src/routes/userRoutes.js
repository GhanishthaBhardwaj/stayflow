const express = require('express');
const user = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileSchema, changePasswordSchema } = require('../validators/auth');

const router = express.Router();

router.patch('/me', protect, validate(updateProfileSchema), user.updateMe);
router.patch('/me/password', protect, validate(changePasswordSchema), user.changePassword);

module.exports = router;
