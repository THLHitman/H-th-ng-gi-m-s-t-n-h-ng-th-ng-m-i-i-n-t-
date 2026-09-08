import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Các endpoint công khai (không cần gắn token) ────────────
const PUBLIC_ENDPOINTS = ['/don-hang/track', '/danh-muc/static-map', '/danh-muc/vietmap-key']

// ── Request: gắn token (bỏ qua endpoint công khai) ─────────
api.interceptors.request.use(cfg => {
  const isPublic = PUBLIC_ENDPOINTS.some(ep => cfg.url?.includes(ep))
  if (!isPublic) {
    const token = localStorage.getItem('token')
    if (token) cfg.headers.Authorization = `Bearer ${token}`
  }
  return cfg
})

// ── Response: xử lý lỗi chung ──────────────────────────────
const PUBLIC_PATHS = ['/tra-cuu', '/login', '/register']

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      const currentPath = window.location.pathname
      const isPublicPage = PUBLIC_PATHS.some(p => currentPath.startsWith(p))
      if (!isPublicPage) {
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

// ── Auth ────────────────────────────────────────────────────
export const authApi = {
  login:          (data) => api.post('/auth/login', data),
  register:       (data) => api.post('/auth/register', data),
  profile:        ()     => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  updateAddress:  (data) => api.put('/auth/customer/address', data),
}

// ── Đơn hàng ────────────────────────────────────────────────
export const donHangApi = {
  list:           (params) => api.get('/don-hang', { params }),
  detail:         (ma)     => api.get(`/don-hang/${ma}`),
  track:          (data)   => api.post('/don-hang/track', data),
  create:         (data)   => api.post('/don-hang', data),
  createCustomer: (data)   => api.post('/don-hang/customer', data),
  update:         (ma, data) => api.put(`/don-hang/${ma}`, data),
  dieuPhoi:       (ma, data) => api.put(`/don-hang/${ma}/dieu-phoi`, data),
  autoDieuPhoi:   () => api.post('/don-hang/auto-dieu-phoi'),
}

// ── Quét mã ─────────────────────────────────────────────────
export const quetMaApi = {
  quet:      (data)   => api.post('/quet-ma', data),
  lichSu:    (ma)     => api.get(`/quet-ma/lich-su/${ma}`),
  phanLoai:  (params) => api.get('/quet-ma/phan-loai', { params }),
}

// ── Tài khoản ───────────────────────────────────────────────
export const taiKhoanApi = {
  list:            (params) => api.get('/tai-khoan', { params }),
  vaiTroList:      ()       => api.get('/tai-khoan/vai-tro-list'),
  create:          (data)   => api.post('/tai-khoan', data),
  updateTrangThai: (id, trang_thai) => api.put(`/tai-khoan/${id}/trang-thai`, { trang_thai }),
  updateVaiTro:    (id, vai_tro_id) => api.put(`/tai-khoan/${id}/vai-tro`, { vai_tro_id }),
  resetPassword:   (id, mat_khau_moi) => api.put(`/tai-khoan/${id}/reset-password`, { mat_khau_moi }),
  delete:          (id) => api.delete(`/tai-khoan/${id}`),
}

// ── Danh mục ────────────────────────────────────────────────
export const danhMucApi = {
  tinhThanh: ()           => api.get('/danh-muc/tinh-thanh'),
  xaPhuong:  (ma_tinh)    => api.get('/danh-muc/xa-phuong', { params: { ma_tinh } }),
  buuCuc:    (params)     => api.get('/danh-muc/buu-cuc', { params }),
  loaiHang:  ()           => api.get('/danh-muc/loai-hang'),
  dichVu:    ()           => api.get('/danh-muc/dich-vu'),
  nhanVien:  (params)     => api.get('/danh-muc/nhan-vien', { params }),
  createBuuCuc: (data)    => api.post('/danh-muc/buu-cuc', data),
  geocode:      (data)    => api.post('/danh-muc/geocode', data),
  autocompleteDiaChi: (text, limit = 10) => api.get('/danh-muc/dia-chi-goi-y', { params: { text, limit } }),
  placeDetail:       (ref_id)            => api.get('/danh-muc/dia-chi-chi-tiet', { params: { ref_id } }),
  buuCucGanNhat:     (data)              => api.post('/danh-muc/buu-cuc-gan-nhat', data),
  // Proxy Static Map — trả về Blob URL để dùng trong <img>
  staticMap: async ({ lat, lng, address, zoom = 16, size = '600x400' }) => {
    const res = await api.post('/danh-muc/static-map',
      { lat, lng, address, zoom, size },
      { responseType: 'blob' }
    )
    return URL.createObjectURL(res.data)
  },
  vietmapKey: () => api.get('/danh-muc/vietmap-key'),
}

// ── Giám sát đóng gói ─────────────────────────────────────────
export const dongGoiApi = {
  getDetail: (ma) => api.get(`/dong-goi/${ma}`),
  xacNhan: (ma, formData) => api.post(`/dong-goi/${ma}/xac-nhan`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
}

export default api
