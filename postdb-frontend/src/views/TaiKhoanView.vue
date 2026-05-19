<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { taiKhoanApi, danhMucApi } from '@/services/api'
import Pagination from '@/components/shared/Pagination.vue'
import {
  Plus, Lock, Unlock, KeyRound, Search, RefreshCw,
  Shield, ChevronDown, Eye, EyeOff, X, Check,
  UserCheck, AlertTriangle, Users, UserX
} from 'lucide-vue-next'

// ── State ─────────────────────────────────────────────────
const state = reactive({ list: [], total: 0, loading: false, page: 1, limit: 15 })
const filters = reactive({ keyword: '', ma_vai_tro: '', trang_thai: '' })
const vaiTroList = ref([])
const nhanVienList = ref([])

// ── Toast ─────────────────────────────────────────────────
const toast = ref({ show: false, type: 'success', text: '' })
function showToast(type, text) {
  toast.value = { show: true, type, text }
  setTimeout(() => toast.value.show = false, 3000)
}

// ── Modal: Tạo tài khoản ─────────────────────────────────
const createModal = ref(false)
const showPass = ref(false)
const createForm = reactive({ 
  username: '', password: '', vai_tro_id: '', nhan_vien_id: '', khach_hang_id: '',
  ho_ten: '', so_dien_thoai: '', buu_cuc_id: '', ten_vi_tri_mo_ta: ''
})
const createLoading = ref(false)
const createError = ref('')
const buuCucList = ref([])

function openCreate() {
  Object.assign(createForm, { 
    username: '', password: '', vai_tro_id: '', nhan_vien_id: '', khach_hang_id: '',
    ho_ten: '', so_dien_thoai: '', buu_cuc_id: '', ten_vi_tri_mo_ta: ''
  })
  createError.value = ''
  showPass.value = false
  createModal.value = true
}

async function submitCreate() {
  createError.value = ''
  if (!createForm.username || !createForm.password || !createForm.vai_tro_id) {
    createError.value = 'Vui lòng điền đầy đủ các trường bắt buộc'
    return
  }
  if (createForm.password.length < 6) {
    createError.value = 'Mật khẩu phải ít nhất 6 ký tự'
    return
  }
  
  // Check if employee role requires full name and postal office
  const selectedRole = vaiTroList.value.find(v => v.vai_tro_id == createForm.vai_tro_id)
  const isEmployeeRole = selectedRole && ['ADMIN', 'QUAN_LY', 'KHO', 'SHIPPER'].includes(selectedRole.ma_vai_tro)
  
  if (isEmployeeRole && selectedRole.ma_vai_tro !== 'ADMIN') {
    if (!createForm.ho_ten) {
      createError.value = 'Họ tên nhân viên là bắt buộc'
      return
    }
    if (!createForm.buu_cuc_id) {
      createError.value = 'Bưu cục phụ trách là bắt buộc'
      return
    }
  }
  
  createLoading.value = true
  try {
    const payload = {
      username: createForm.username,
      password: createForm.password,
      vai_tro_id: createForm.vai_tro_id,
      nhan_vien_id: createForm.nhan_vien_id || null,
      khach_hang_id: createForm.khach_hang_id || null,
    }
    
    // Add employee fields if provided
    if (createForm.ho_ten) payload.ho_ten = createForm.ho_ten
    if (createForm.so_dien_thoai) payload.so_dien_thoai = createForm.so_dien_thoai
    if (createForm.buu_cuc_id) payload.buu_cuc_id = parseInt(createForm.buu_cuc_id)
    if (createForm.ten_vi_tri_mo_ta) payload.ten_vi_tri_mo_ta = createForm.ten_vi_tri_mo_ta
    
    await taiKhoanApi.create(payload)
    createModal.value = false
    showToast('success', `Tạo tài khoản '${createForm.username}' thành công`)
    fetchList()
  } catch (e) {
    createError.value = e.response?.data?.message || 'Tạo thất bại'
  } finally {
    createLoading.value = false
  }
}

// ── Modal: Đổi vai trò ────────────────────────────────────
const roleModal = ref({ show: false, id: null, username: '', current_vai_tro_id: null, new_vai_tro_id: '' })
const roleLoading = ref(false)

function openRoleModal(tk) {
  const current = vaiTroList.value.find(v => v.ma_vai_tro === tk.ma_vai_tro)
  roleModal.value = {
    show: true, id: tk.tai_khoan_id, username: tk.username,
    current_vai_tro_id: current?.vai_tro_id || null,
    new_vai_tro_id: '',
  }
}

async function submitChangeRole() {
  if (!roleModal.value.new_vai_tro_id) return
  roleLoading.value = true
  try {
    await taiKhoanApi.updateVaiTro(roleModal.value.id, roleModal.value.new_vai_tro_id)
    roleModal.value.show = false
    showToast('success', `Đã cập nhật vai trò cho '${roleModal.value.username}'`)
    fetchList()
  } catch (e) {
    showToast('error', e.response?.data?.message || 'Đổi vai trò thất bại')
  } finally {
    roleLoading.value = false
  }
}

// ── Modal: Reset mật khẩu ─────────────────────────────────
const resetModal = ref({ show: false, id: null, username: '', password: '', showPass: false })
const resetLoading = ref(false)

function openResetModal(tk) {
  resetModal.value = { show: true, id: tk.tai_khoan_id, username: tk.username, password: '', showPass: false }
}

async function submitReset() {
  if (!resetModal.value.password || resetModal.value.password.length < 6) {
    showToast('error', 'Mật khẩu mới phải ít nhất 6 ký tự')
    return
  }
  resetLoading.value = true
  try {
    await taiKhoanApi.resetPassword(resetModal.value.id, resetModal.value.password)
    resetModal.value.show = false
    showToast('success', `Đã reset mật khẩu cho '${resetModal.value.username}'`)
  } catch (e) {
    showToast('error', e.response?.data?.message || 'Thất bại')
  } finally {
    resetLoading.value = false
  }
}

// ── Modal: Xóa tài khoản ──────────────────────────────────
const deleteModal = ref({ show: false, id: null, username: '' })
const deleteLoading = ref(false)

function openDeleteModal(tk) {
  deleteModal.value = { show: true, id: tk.tai_khoan_id, username: tk.username }
}

async function submitDelete() {
  deleteLoading.value = true
  try {
    await taiKhoanApi.delete(deleteModal.value.id)
    deleteModal.value.show = false
    showToast('success', `Đã xóa tài khoản '${deleteModal.value.username}' thành công`)
    fetchList()
  } catch (e) {
    showToast('error', e.response?.data?.message || 'Xóa thất bại')
  } finally {
    deleteLoading.value = false
  }
}
// ── Khoá / Mở khoá ───────────────────────────────────────
const lockLoading = ref(null)
async function toggleLock(tk) {
  lockLoading.value = tk.tai_khoan_id
  const next = tk.trang_thai === 'active' ? 'locked' : 'active'
  try {
    await taiKhoanApi.updateTrangThai(tk.tai_khoan_id, next)
    showToast('success', next === 'locked' ? `Đã khoá '${tk.username}'` : `Đã mở khoá '${tk.username}'`)
    fetchList()
  } catch (e) {
    showToast('error', e.response?.data?.message || 'Thất bại')
  } finally {
    lockLoading.value = null
  }
}

// ── Fetch ─────────────────────────────────────────────────
let searchTimer
function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { state.page = 1; fetchList() }, 400)
}

async function fetchList() {
  state.loading = true
  try {
    const params = { page: state.page, limit: state.limit }
    if (filters.ma_vai_tro) params.ma_vai_tro = filters.ma_vai_tro
    if (filters.trang_thai) params.trang_thai = filters.trang_thai
    const { data } = await taiKhoanApi.list(params)
    let list = data.data
    if (filters.keyword) {
      const kw = filters.keyword.toLowerCase()
      list = list.filter(tk =>
        tk.username.toLowerCase().includes(kw) ||
        (tk.ho_ten || '').toLowerCase().includes(kw) ||
        (tk.ho_ten_kh || '').toLowerCase().includes(kw)
      )
    }
    state.list  = list
    state.total = data.pagination.total
  } finally { state.loading = false }
}

// ── Stats ─────────────────────────────────────────────────
const stats = computed(() => ({
  total:  state.total,
  active: state.list.filter(t => t.trang_thai === 'active').length,
  locked: state.list.filter(t => t.trang_thai === 'locked').length,
}))

// ── Style helpers ─────────────────────────────────────────
const roleStyle = {
  ADMIN:      { class: 'bg-red-100 text-red-700',        icon: '👑' },
  QUAN_LY:    { class: 'bg-purple-100 text-purple-700',  icon: '📊' },
  KHO:        { class: 'bg-blue-100 text-blue-700',      icon: '🏭' },
  SHIPPER:    { class: 'bg-emerald-100 text-emerald-700',icon: '🛵' },
  KHACH_HANG: { class: 'bg-gray-100 text-gray-600',      icon: '👤' },
}
const trangThaiStyle = {
  active:  'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  locked:  'bg-red-50 text-red-600 ring-1 ring-red-200',
  pending: 'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200',
}

onMounted(async () => {
  fetchList()
  const [r1, r2, r3] = await Promise.all([
    taiKhoanApi.vaiTroList(),
    danhMucApi.nhanVien({}),
    danhMucApi.buuCuc({}),
  ])
  vaiTroList.value  = r1.data.data
  nhanVienList.value = r2.data.data
  buuCucList.value = r3.data.data || []
})
</script>

<template>
  <div class="animate-fade-in">

    <!-- Toast -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="toast.show"
          class="fixed bottom-6 right-6 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-medium"
          :class="toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-500 text-white'">
          <Check v-if="toast.type === 'success'" :size="15" />
          <AlertTriangle v-else :size="15" />
          {{ toast.text }}
        </div>
      </Transition>
    </Teleport>

    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Quản lý tài khoản</h1>
        <p class="text-sm text-slate-500 mt-0.5">Tạo tài khoản, phân quyền và quản lý truy cập hệ thống</p>
      </div>
      <button @click="openCreate" class="btn-primary">
        <Plus :size="16" /> Tạo tài khoản
      </button>
    </div>

    <!-- Stat cards -->
    <div class="grid grid-cols-3 gap-3 mb-4">
      <div class="card p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-brand-100 flex items-center justify-center">
          <Users :size="18" class="text-brand-600" />
        </div>
        <div>
          <p class="text-2xl font-bold font-display text-slate-800">{{ stats.total }}</p>
          <p class="text-xs text-slate-400">Tổng tài khoản</p>
        </div>
      </div>
      <div class="card p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
          <UserCheck :size="18" class="text-emerald-600" />
        </div>
        <div>
          <p class="text-2xl font-bold font-display text-slate-800">{{ stats.active }}</p>
          <p class="text-xs text-slate-400">Hoạt động</p>
        </div>
      </div>
      <div class="card p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center">
          <UserX :size="18" class="text-red-500" />
        </div>
        <div>
          <p class="text-2xl font-bold font-display text-slate-800">{{ stats.locked }}</p>
          <p class="text-xs text-slate-400">Đã khoá</p>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card p-4 mb-4 flex flex-wrap gap-3 items-center">
      <div class="relative flex-1 min-w-[200px]">
        <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input v-model="filters.keyword" @input="onSearch"
          class="input-base !pl-9" placeholder="Tìm username, họ tên..." />
      </div>
      <select v-model="filters.ma_vai_tro" @change="state.page=1; fetchList()" class="input-base !w-auto">
        <option value="">Tất cả vai trò</option>
        <option v-for="v in vaiTroList" :key="v.vai_tro_id" :value="v.ma_vai_tro">{{ v.ten_vai_tro }}</option>
      </select>
      <select v-model="filters.trang_thai" @change="state.page=1; fetchList()" class="input-base !w-auto">
        <option value="">Tất cả trạng thái</option>
        <option value="active">Hoạt động</option>
        <option value="locked">Đã khoá</option>
        <option value="pending">Chờ kích hoạt</option>
      </select>
      <button @click="fetchList" class="btn-secondary !px-3">
        <RefreshCw :size="15" :class="{ 'animate-spin': state.loading }" />
      </button>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="state.loading" class="flex justify-center py-16">
        <div class="w-6 h-6 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
      </div>

      <template v-else>
        <div v-if="!state.list.length" class="flex flex-col items-center justify-center py-16 text-slate-400">
          <Users :size="40" class="mb-3 opacity-20" />
          <p class="text-sm">Không tìm thấy tài khoản nào</p>
        </div>

        <table v-else class="table-base">
          <thead>
            <tr>
              <th>Tài khoản</th>
              <th>Họ tên</th>
              <th>Vai trò</th>
              <th>Bưu cục / Tuyến</th>
              <th>Trạng thái</th>
              <th>Đăng nhập cuối</th>
              <th class="text-right pr-4">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tk in state.list" :key="tk.tai_khoan_id">

              <td>
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                    :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class">
                    {{ (roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}
                  </div>
                  <div>
                    <p class="font-mono font-semibold text-slate-800 text-sm">{{ tk.username }}</p>
                    <p class="text-[10px] text-slate-400 font-mono">#{{ tk.tai_khoan_id }}</p>
                  </div>
                </div>
              </td>

              <td>
                <p class="text-slate-700 font-medium">{{ tk.ho_ten || tk.ho_ten_kh || '—' }}</p>
                <p v-if="tk.so_dien_thoai" class="text-xs text-slate-400">{{ tk.so_dien_thoai }}</p>
              </td>

              <td>
                <!-- Click badge để mở modal phân quyền -->
                <button @click="openRoleModal(tk)"
                  class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ring-1 transition-all hover:opacity-80"
                  :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class"
                  title="Click để đổi vai trò">
                  {{ tk.ten_vai_tro }}
                  <ChevronDown :size="11" class="opacity-60" />
                </button>
              </td>

              <td>
                <p class="text-sm text-slate-600">{{ tk.ten_buu_cuc || '—' }}</p>
                <p v-if="tk.ten_vi_tri_mo_ta" class="text-xs text-slate-400">{{ tk.ten_vi_tri_mo_ta }}</p>
              </td>

              <td>
                <span class="badge-trang-thai" :class="trangThaiStyle[tk.trang_thai] || ''">
                  <span class="w-1.5 h-1.5 rounded-full bg-current" />
                  {{ { active: 'Hoạt động', locked: 'Đã khoá', pending: 'Chờ duyệt' }[tk.trang_thai] || tk.trang_thai }}
                </span>
              </td>

              <td class="text-xs text-slate-400">
                {{ tk.lan_dang_nhap_cuoi
                    ? new Date(tk.lan_dang_nhap_cuoi).toLocaleString('vi-VN')
                    : 'Chưa đăng nhập' }}
              </td>

              <td>
                <div class="flex items-center justify-end gap-1 pr-1">
                  <!-- Khoá / Mở khoá -->
                  <button @click="toggleLock(tk)" :disabled="lockLoading === tk.tai_khoan_id"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
                    :class="tk.trang_thai === 'active'
                      ? 'text-slate-500 hover:bg-red-50 hover:text-red-600'
                      : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'">
                    <div v-if="lockLoading === tk.tai_khoan_id" class="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
                    <Lock   v-else-if="tk.trang_thai === 'active'" :size="14" />
                    <Unlock v-else :size="14" />
                    <span class="hidden xl:inline">{{ tk.trang_thai === 'active' ? 'Khoá' : 'Mở khoá' }}</span>
                  </button>

                  <!-- Phân quyền -->
                  <button @click="openRoleModal(tk)"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-purple-50 hover:text-purple-600 transition-all">
                    <Shield :size="14" />
                    <span class="hidden xl:inline">Phân quyền</span>
                  </button>

                  <!-- Reset pass -->
                  <button @click="openResetModal(tk)"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-brand-50 hover:text-brand-600 transition-all">
                    <KeyRound :size="14" />
                    <span class="hidden xl:inline">Reset pass</span>
                  </button>

                  <!-- Xóa -->
                  <button @click="openDeleteModal(tk)"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all">
                    <X :size="14" />
                    <span class="hidden xl:inline">Xóa</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <Pagination
          :page="state.page"
          :total-pages="Math.ceil(state.total / state.limit)"
          :total="state.total"
          @change="p => { state.page = p; fetchList() }"
        />
      </template>
    </div>

    <!-- ════ Modal: Tạo tài khoản ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="createModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" @click.self="createModal = false">
          <div class="card p-0 w-full max-w-lg animate-slide-up overflow-hidden">
            <div class="flex items-center justify-between px-6 py-4 border-b border-surface-100">
              <h2 class="text-lg font-semibold font-display">Tạo tài khoản mới</h2>
              <button @click="createModal = false" class="p-1.5 rounded-lg hover:bg-surface-100 text-slate-400"><X :size="18" /></button>
            </div>
            <div class="px-6 py-5 space-y-4">
              <Transition name="fade">
                <div v-if="createError" class="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">
                  <AlertTriangle :size="15" class="shrink-0" /> {{ createError }}
                </div>
              </Transition>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">Username <span class="text-red-500">*</span></label>
                  <input v-model="createForm.username" class="input-base font-mono" placeholder="ten.dangnhap" autocomplete="off" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu <span class="text-red-500">*</span></label>
                  <div class="relative">
                    <input v-model="createForm.password" :type="showPass ? 'text' : 'password'" class="input-base pr-9" placeholder="Tối thiểu 6 ký tự" />
                    <button type="button" @click="showPass = !showPass" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <Eye v-if="!showPass" :size="15" /><EyeOff v-else :size="15" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Vai trò <span class="text-red-500">*</span></label>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <label v-for="vt in vaiTroList" :key="vt.vai_tro_id"
                    class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-sm transition-all"
                    :class="createForm.vai_tro_id == vt.vai_tro_id
                      ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-300'
                      : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50'">
                    <input type="radio" v-model="createForm.vai_tro_id" :value="vt.vai_tro_id" class="sr-only" />
                    <span class="text-base">{{ (roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}</span>
                    <span class="font-medium text-slate-700 text-xs leading-tight">{{ vt.ten_vai_tro }}</span>
                    <Check v-if="createForm.vai_tro_id == vt.vai_tro_id" :size="13" class="ml-auto text-brand-600 shrink-0" />
                  </label>
                </div>
              </div>

              <!-- Employee fields: show when non-customer role is selected -->
              <div v-if="createForm.vai_tro_id && vaiTroList.find(v => v.vai_tro_id == createForm.vai_tro_id)?.ma_vai_tro !== 'KHACH_HANG'" class="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">Họ tên nhân viên <span class="text-red-500">*</span></label>
                  <input v-model="createForm.ho_ten" class="input-base" placeholder="VD: Nguyễn Văn A" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1.5">Số điện thoại</label>
                    <input v-model="createForm.so_dien_thoai" type="tel" class="input-base" placeholder="0901234567" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1.5">Bưu cục phụ trách <span class="text-red-500">*</span></label>
                    <select v-model="createForm.buu_cuc_id" class="input-base">
                      <option value="">— Chọn bưu cục —</option>
                      <option v-for="bc in buuCucList" :key="bc.buu_cuc_id" :value="bc.buu_cuc_id">
                        {{ bc.ten_buu_cuc }}
                      </option>
                    </select>
                  </div>
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">Mô tả vị trí (tuyến, khu vực)</label>
                  <input v-model="createForm.ten_vi_tri_mo_ta" class="input-base" placeholder="VD: Tuyến Trúc Bạch - Ba Đình" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">Liên kết nhân viên (cũ)</label>
                  <select v-model="createForm.nhan_vien_id" class="input-base text-xs">
                    <option value="">— Không liên kết —</option>
                    <option v-for="nv in nhanVienList" :key="nv.nv_id" :value="nv.nv_id">{{ nv.ma_nv }} — {{ nv.ho_ten }}</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1.5">ID khách hàng (nếu có)</label>
                  <input v-model="createForm.khach_hang_id" type="number" class="input-base" placeholder="kh_id" />
                </div>
              </div>
            </div>
            <div class="flex gap-3 px-6 py-4 border-t border-surface-100 bg-surface-50">
              <button @click="createModal = false" class="btn-secondary flex-1">Huỷ</button>
              <button @click="submitCreate" :disabled="createLoading" class="btn-primary flex-1">
                <span v-if="createLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <Plus v-else :size="15" />
                {{ createLoading ? 'Đang tạo...' : 'Tạo tài khoản' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Phân quyền / Đổi vai trò ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="roleModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" @click.self="roleModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden">
            <div class="flex items-center justify-between px-5 py-4 border-b border-surface-100">
              <div>
                <h2 class="text-base font-semibold font-display">Phân quyền tài khoản</h2>
                <p class="text-xs text-slate-400 font-mono mt-0.5">@{{ roleModal.username }}</p>
              </div>
              <button @click="roleModal.show = false" class="p-1.5 rounded-lg hover:bg-surface-100 text-slate-400"><X :size="16" /></button>
            </div>
            <div class="px-5 py-4 space-y-2">
              <p class="text-xs text-slate-500 mb-3">Chọn vai trò mới — vai trò quyết định quyền truy cập trong hệ thống:</p>
              <label v-for="vt in vaiTroList" :key="vt.vai_tro_id"
                class="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all"
                :class="roleModal.new_vai_tro_id == vt.vai_tro_id
                  ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-300'
                  : roleModal.current_vai_tro_id == vt.vai_tro_id
                    ? 'border-slate-300 bg-slate-50'
                    : 'border-surface-200 hover:border-surface-300'">
                <input type="radio" v-model="roleModal.new_vai_tro_id" :value="vt.vai_tro_id" class="sr-only" />
                <span class="w-8 h-8 rounded-lg flex items-center justify-center text-base" :class="(roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).class">
                  {{ (roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}
                </span>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-semibold text-slate-800">{{ vt.ten_vai_tro }}</p>
                  <p class="text-xs text-slate-400 truncate">{{ vt.mo_ta }}</p>
                </div>
                <span v-if="roleModal.current_vai_tro_id == vt.vai_tro_id && roleModal.new_vai_tro_id != vt.vai_tro_id"
                  class="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-medium shrink-0">Hiện tại</span>
                <Check v-else-if="roleModal.new_vai_tro_id == vt.vai_tro_id" :size="16" class="text-brand-600 shrink-0" />
              </label>
            </div>
            <div class="flex gap-3 px-5 py-4 border-t border-surface-100 bg-surface-50">
              <button @click="roleModal.show = false" class="btn-secondary flex-1">Huỷ</button>
              <button @click="submitChangeRole"
                :disabled="roleLoading || !roleModal.new_vai_tro_id || roleModal.new_vai_tro_id == roleModal.current_vai_tro_id"
                class="btn-primary flex-1">
                <span v-if="roleLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <Shield v-else :size="14" />
                {{ roleLoading ? '...' : 'Xác nhận' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Reset mật khẩu ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="resetModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" @click.self="resetModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden">
            <div class="flex items-center justify-between px-5 py-4 border-b border-surface-100">
              <div>
                <h2 class="text-base font-semibold font-display">Reset mật khẩu</h2>
                <p class="text-xs text-slate-400 font-mono mt-0.5">@{{ resetModal.username }}</p>
              </div>
              <button @click="resetModal.show = false" class="p-1.5 rounded-lg hover:bg-surface-100 text-slate-400"><X :size="16" /></button>
            </div>
            <div class="px-5 py-5">
              <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu mới</label>
              <div class="relative">
                <input v-model="resetModal.password" :type="resetModal.showPass ? 'text' : 'password'"
                  class="input-base pr-10" placeholder="Tối thiểu 6 ký tự" @keyup.enter="submitReset" />
                <button type="button" @click="resetModal.showPass = !resetModal.showPass" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <Eye v-if="!resetModal.showPass" :size="15" /><EyeOff v-else :size="15" />
                </button>
              </div>
              <p class="text-xs text-slate-400 mt-2.5 p-2.5 bg-amber-50 rounded-lg border border-amber-100">
                ⚠️ Mật khẩu mới có hiệu lực ngay. Người dùng cần đăng nhập lại.
              </p>
            </div>
            <div class="flex gap-3 px-5 py-4 border-t border-surface-100 bg-surface-50">
              <button @click="resetModal.show = false" class="btn-secondary flex-1">Huỷ</button>
              <button @click="submitReset" :disabled="resetLoading" class="btn-primary flex-1">
                <span v-if="resetLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <KeyRound v-else :size="14" />
                {{ resetLoading ? '...' : 'Xác nhận reset' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Xóa tài khoản ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="deleteModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" @click.self="deleteModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden border-red-100">
            <div class="flex items-center justify-between px-5 py-4 border-b border-red-100 bg-red-50">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle :size="16" class="text-red-600" />
                </div>
                <div>
                  <h2 class="text-base font-semibold font-display text-red-900">Xác nhận xóa tài khoản</h2>
                  <p class="text-xs text-red-600 font-mono mt-0.5">@{{ deleteModal.username }}</p>
                </div>
              </div>
              <button @click="deleteModal.show = false" class="p-1.5 rounded-lg hover:bg-red-100 text-slate-400"><X :size="16" /></button>
            </div>
            <div class="px-5 py-5 space-y-3">
              <p class="text-sm text-slate-700">Bạn chắc chắn muốn xóa tài khoản <strong>{{ deleteModal.username }}</strong> không?</p>
              <p class="text-xs text-slate-500 p-2.5 bg-red-50 rounded-lg border border-red-100">
                ⚠️ <strong>Cảnh báo:</strong> Hành động này không thể hoàn tác. Tài khoản sẽ bị xóa vĩnh viễn.
              </p>
            </div>
            <div class="flex gap-3 px-5 py-4 border-t border-surface-100 bg-surface-50">
              <button @click="deleteModal.show = false" class="btn-secondary flex-1">Huỷ</button>
              <button @click="submitDelete" :disabled="deleteLoading" class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                <span v-if="deleteLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <X v-else :size="14" />
                {{ deleteLoading ? 'Đang xóa...' : 'Xóa tài khoản' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

  </div>
</template>
