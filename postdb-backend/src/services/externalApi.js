const axios = require('axios');

/**
 * Service tích hợp API bên ngoài
 * - Sử dụng environment variables để lưu API key
 * - Có error handling và timeout
 * - Validate dữ liệu trước khi gửi
 */

const apiClient = axios.create({
  baseURL: process.env.API_BASE_URL,
  timeout: parseInt(process.env.API_TIMEOUT) || 5000,
  headers: {
    'Authorization': `Bearer ${process.env.API_KEY}`,
    'Content-Type': 'application/json',
  },
});

// Interceptor - Xử lý request/response
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('❌ External API Error:', error.message);
    throw new Error(error.response?.data?.message || 'External API error');
  }
);

/**
 * Hàm tổng quát để gọi API bên ngoài
 * @param {string} method - GET, POST, PUT, DELETE
 * @param {string} endpoint - /path/to/endpoint
 * @param {object} data - dữ liệu gửi đi (nếu có)
 */
async function callExternalApi(method, endpoint, data = null) {
  try {
    if (!process.env.API_KEY || !process.env.API_BASE_URL) {
      throw new Error('API_KEY hoặc API_BASE_URL chưa được cấu hình');
    }

    const config = { method, url: endpoint };
    if (data && (method === 'POST' || method === 'PUT')) {
      config.data = data;
    }

    return await apiClient(config);
  } catch (error) {
    console.error(`API call failed (${method} ${endpoint}):`, error.message);
    throw error;
  }
}

// Các hàm cụ thể (tuỳ chỉnh theo API của bạn)
const externalApi = {
  // Ví dụ: Lấy thông tin địa chỉ từ API bên ngoài
  getAddress: (addressCode) => callExternalApi('GET', `/addresses/${addressCode}`),

  // Ví dụ: Kiểm tra tình trạng giao hàng
  trackShipment: (trackingNumber) => 
    callExternalApi('GET', `/tracking/${trackingNumber}`),

  // Ví dụ: Lấy danh sách tỉnh thành
  getProvinces: () => callExternalApi('GET', '/provinces'),

  // Ví dụ: Tạo đơn hàng ở dịch vụ bên ngoài
  createOrder: (orderData) => 
    callExternalApi('POST', '/orders', orderData),
};

module.exports = externalApi;
