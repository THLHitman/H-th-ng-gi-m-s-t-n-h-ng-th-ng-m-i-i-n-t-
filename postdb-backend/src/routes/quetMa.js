const router = require('express').Router();
const { authenticate, canScan } = require('../middleware/auth');
const { quetMa, getLichSuQuet } = require('../controllers/quetMaController');

router.use(authenticate);

router.post('/',                          canScan, quetMa);
router.get('/lich-su/:ma_van_don',        getLichSuQuet);

module.exports = router;
