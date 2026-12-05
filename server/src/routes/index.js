const express = require('express');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const destinationRoutes = require('./destinationRoutes');
const packageRoutes = require('./packageRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'StayFlow API is running', data: {} });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/destinations', destinationRoutes);
router.use('/packages', packageRoutes);

module.exports = router;
