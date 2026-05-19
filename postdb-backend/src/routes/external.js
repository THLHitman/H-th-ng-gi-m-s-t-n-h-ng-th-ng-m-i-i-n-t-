const express = require('express');
const { authenticate } = require('../middleware/auth');
const externalApi = require('../services/externalApi');

const router = express.Router();

// Ví dụ: Lấy danh sách tỉnh thành từ API bên ngoài
router.get('/provinces', authenticate, async (req, res, next) => {
  try {
    const provinces = await externalApi.getProvinces();
    res.json(provinces);
  } catch (error) {
    next(error);
  }
});

// Ví dụ: Theo dõi đơn hàng
router.get('/track/:trackingNumber', authenticate, async (req, res, next) => {
  try {
    const { trackingNumber } = req.params;
    
    // Validate
    if (!trackingNumber || trackingNumber.length < 5) {
      return res.status(400).json({ error: 'Mã tracking không hợp lệ' });
    }

    const tracking = await externalApi.trackShipment(trackingNumber);
    res.json(tracking);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
