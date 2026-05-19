// src/routes/auth.js
const router = require('express').Router();
const { login, register, getProfile, changePassword, updateCustomerAddress } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register',        register);
router.post('/login',           login);
router.get('/profile',          authenticate, getProfile);
router.put('/change-password',  authenticate, changePassword);
router.put('/customer/address', authenticate, updateCustomerAddress);

module.exports = router;
