// ─── Global error handler ─────────────────────────────────
const errorHandler = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ERROR:`, err.message);
  if (process.env.NODE_ENV === 'development') console.error(err.stack);

  // MySQL errors
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Dữ liệu đã tồn tại (trùng lặp)' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ success: false, message: 'Dữ liệu tham chiếu không tồn tại' });
  }

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Lỗi hệ thống, vui lòng thử lại sau'
  });
};

// ─── 404 handler ──────────────────────────────────────────
const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} không tồn tại` });
};

module.exports = { errorHandler, notFound };
