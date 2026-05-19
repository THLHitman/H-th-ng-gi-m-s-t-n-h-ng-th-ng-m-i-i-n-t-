import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || null)
  const user  = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const isLoggedIn  = computed(() => !!token.value)
  const role        = computed(() => user.value?.ma_vai_tro || '')
  const isAdmin     = computed(() => role.value === 'ADMIN')
  const isQuanLy    = computed(() => role.value === 'QUAN_LY')
  const isKho       = computed(() => role.value === 'KHO')
  const isShipper   = computed(() => role.value === 'SHIPPER')
  const isKhachHang = computed(() => role.value === 'KHACH_HANG')
  const canScan     = computed(() => ['ADMIN','KHO','SHIPPER'].includes(role.value))
  const canManage   = computed(() => ['ADMIN','QUAN_LY'].includes(role.value))

  async function login(username, password) {
    const { data } = await authApi.login({ username, password })
    token.value = data.token
    user.value  = data.user
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    return data
  }

  function logout() {
    token.value = null
    user.value  = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  async function fetchProfile() {
    const { data } = await authApi.profile()
    user.value = data.data
    localStorage.setItem('user', JSON.stringify(data.data))
  }

  return { token, user, isLoggedIn, role, isAdmin, isQuanLy, isKho, isShipper, isKhachHang, canScan, canManage, login, logout, fetchProfile }
})
