require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');

const { testConnection }          = require('./config/database');
const { errorHandler, notFound }  = require('./middleware/errorHandler');

const authRoutes      = require('./routes/auth');
const donHangRoutes   = require('./routes/donHang');
const quetMaRoutes    = require('./routes/quetMa');
const taiKhoanRoutes  = require('./routes/taiKhoan');
const danhMucRoutes   = require('./routes/danhMuc');
const externalRoutes  = require('./routes/external');
const dongGoiRoutes   = require('./routes/dongGoi');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── Health check ─────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// ─── API Routes ───────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/don-hang',   donHangRoutes);
app.use('/api/quet-ma',    quetMaRoutes);
app.use('/api/tai-khoan',  taiKhoanRoutes);
app.use('/api/danh-muc',   danhMucRoutes);
app.use('/api/external',   externalRoutes);
app.use('/api/dong-goi',   dongGoiRoutes);

// Phục vụ tĩnh thư mục uploads để tải ảnh/video minh chứng
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─── Error handling ───────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────
async function start() {
  await testConnection();
  app.listen(PORT, '0.0.0.0', () => {
    const os = require('os');
    const getLocalIP = () => {
      const interfaces = os.networkInterfaces();
      for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
          if (iface.family === 'IPv4' && !iface.internal) return iface.address;
        }
      }
      return 'localhost';
    };
    const ip = getLocalIP();
    console.log(`🚀 Server chạy tại http://localhost:${PORT}`);
    console.log(`🌐 Truy cập LAN: http://${ip}:${PORT}`);
    console.log(`📋 Môi trường: ${process.env.NODE_ENV || 'development'}`);
  });
}

start();
