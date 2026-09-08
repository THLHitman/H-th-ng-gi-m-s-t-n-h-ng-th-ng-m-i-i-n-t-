<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { taiKhoanApi, danhMucApi } from '@/services/api'
import Pagination from '@/components/shared/Pagination.vue'
import {
  Plus, Lock, Unlock, KeyRound, Search, RefreshCw,
  Shield, ChevronDown, Eye, EyeOff, X, Check,
  UserCheck, AlertTriangle, Users, UserX, AlertCircle, Info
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
  ho_ten: '', so_dien_thoai: '', buu_cuc_id: ''
})
const createLoading = ref(false)
const createError = ref('')
const buuCucList = ref([])

function openCreate() {
  Object.assign(createForm, { 
    username: '', password: '', vai_tro_id: '', nhan_vien_id: '', khach_hang_id: '',
    ho_ten: '', so_dien_thoai: '', buu_cuc_id: ''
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
    
    if (createForm.ho_ten) payload.ho_ten = createForm.ho_ten
    if (createForm.so_dien_thoai) payload.so_dien_thoai = createForm.so_dien_thoai
    if (createForm.buu_cuc_id) payload.buu_cuc_id = parseInt(createForm.buu_cuc_id)
    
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
  ADMIN:      { class: 'bg-red-50 text-red-600 border border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/25',        icon: '👑' },
  QUAN_LY:    { class: 'bg-purple-50 text-purple-600 border border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25',  icon: '📊' },
  KHO:        { class: 'bg-blue-50 text-blue-600 border border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/25',      icon: '🏭' },
  SHIPPER:    { class: 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25',icon: '🛵' },
  KHACH_HANG: { class: 'bg-zinc-100 text-zinc-600 border border-zinc-200/40 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',      icon: '👤' },
}
const trangThaiStyle = {
  active:  'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/25',
  locked:  'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/25',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/25',
}

onMounted(async () => {
  fetchList()

  try {
    const r1 = await taiKhoanApi.vaiTroList()
    vaiTroList.value = r1.data.data || []
  } catch (e) {
    console.error('Lỗi tải danh sách vai trò:', e)
  }

  try {
    const r2 = await danhMucApi.nhanVien({})
    nhanVienList.value = r2.data.data || []
  } catch (e) {
    console.error('Lỗi tải danh sách nhân viên:', e)
  }

  try {
    const r3 = await danhMucApi.buuCuc({})
    buuCucList.value = r3.data.data || []
  } catch (e) {
    console.error('Lỗi tải danh sách bưu cục:', e)
  }
})
</script>

<template>
  <div class="animate-fade-in space-y-6">

    <!-- Toast message overlay -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="toast.show"
          class="fixed bottom-6 right-6 z-[100] flex items-center gap-2.5 px-4.5 py-3 rounded-2xl shadow-xl text-xs font-bold border"
          :class="toast.type === 'success' ? 'bg-emerald-600 border-emerald-700 text-white' : 'bg-rose-600 border-rose-700 text-white'">
          <Check v-if="toast.type === 'success'" :size="14" />
          <AlertTriangle v-else :size="14" />
          {{ toast.text }}
        </div>
      </Transition>
    </Teleport>

    <!-- Header layout -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Quản trị người dùng & phân quyền</h1>
        <p class="text-sm text-surface-500 mt-1 font-semibold">Tạo tài khoản, điều chỉnh vai trò và kiểm soát trạng thái hoạt động</p>
      </div>
      <button @click="openCreate" class="btn-primary flex items-center gap-1.5 shadow-md shadow-brand-100">
        <Plus :size="16" />
        <span>Thêm tài khoản</span>
      </button>
    </div>

    <!-- Stats cards grid -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="card p-4.5 flex items-center gap-4">
        <div class="w-11 h-11 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center shrink-0">
          <Users :size="20" class="text-brand-600" />
        </div>
        <div>
          <p class="text-xl font-extrabold text-surface-900 dark:text-zinc-100 leading-none">{{ stats.total }}</p>
          <p class="text-[10px] font-bold text-surface-400 dark:text-surface-400 uppercase tracking-wider mt-1.5">Tổng số tài khoản</p>
        </div>
      </div>
      
      <div class="card p-4.5 flex items-center gap-4">
        <div class="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
          <UserCheck :size="20" class="text-emerald-600" />
        </div>
        <div>
          <p class="text-xl font-extrabold text-surface-900 dark:text-zinc-100 leading-none">{{ stats.active }}</p>
          <p class="text-[10px] font-bold text-surface-400 dark:text-surface-400 uppercase tracking-wider mt-1.5">Hoạt động bình thường</p>
        </div>
      </div>
      
      <div class="card p-4.5 flex items-center gap-4">
        <div class="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
          <UserX :size="20" class="text-rose-600" />
        </div>
        <div>
          <p class="text-xl font-extrabold text-surface-900 dark:text-zinc-100 leading-none">{{ stats.locked }}</p>
          <p class="text-[10px] font-bold text-surface-400 dark:text-surface-400 uppercase tracking-wider mt-1.5">Tài khoản đang khóa</p>
        </div>
      </div>
    </div>

    <!-- Filters block -->
    <div class="card p-4 flex flex-col md:flex-row gap-3.5 items-stretch md:items-center">
      <div class="relative flex-1">
        <Search :size="15" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400" />
        <input v-model="filters.keyword" @input="onSearch"
          class="input-base !pl-10 text-xs font-semibold" placeholder="Tìm theo username hoặc họ tên..." />
      </div>
      
      <div class="flex flex-wrap gap-2 items-center">
        <select v-model="filters.ma_vai_tro" @change="state.page=1; fetchList()" class="input-base text-xs font-semibold !w-auto">
          <option value="">Tất cả vai trò</option>
          <option v-for="v in vaiTroList" :key="v.vai_tro_id" :value="v.ma_vai_tro">{{ v.ten_vai_tro }}</option>
        </select>
        
        <select v-model="filters.trang_thai" @change="state.page=1; fetchList()" class="input-base text-xs font-semibold !w-auto">
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="locked">Bị khoá</option>
          <option value="pending">Chờ kích hoạt</option>
        </select>
        
        <button @click="fetchList" class="btn-secondary !p-2.5 shrink-0" title="Tải lại">
          <RefreshCw :size="14" :class="{ 'animate-spin': state.loading }" />
        </button>
      </div>
    </div>

    <!-- Table block -->
    <div class="card overflow-hidden border border-surface-200/60 shadow-sm">
      <div v-if="state.loading" class="flex justify-center py-20 bg-white">
        <div class="w-7 h-7 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
      </div>

      <div v-else>
        <div v-if="!state.list.length" class="flex flex-col items-center justify-center py-20 text-surface-400 bg-white">
          <Users :size="36" class="mb-3 opacity-20 text-brand-500" />
          <p class="text-xs font-bold text-surface-700">Không tìm thấy tài khoản tương ứng</p>
          <p class="text-[11px] text-surface-400 font-semibold mt-1">Vui lòng thử lại với từ khóa khác</p>
        </div>

        <div v-else class="overflow-x-auto">
          <!-- Desktop View -->
          <table class="table-base hidden md:table">
            <thead>
              <tr>
                <th class="!pl-5">Tài khoản đăng nhập</th>
                <th>Họ & tên liên kết</th>
                <th>Phân vai trò</th>
                <th>Chi nhánh bưu cục</th>
                <th>Trạng thái</th>
                <th>Lần đăng nhập cuối</th>
                <th class="text-right pr-5">Thao tác quản trị</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="tk in state.list" :key="tk.tai_khoan_id" class="group">
                <td class="!pl-5">
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-xl flex items-center justify-center text-xs shrink-0 border"
                      :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class">
                      {{ (roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}
                    </div>
                    <div>
                      <p class="font-mono font-bold text-surface-800 dark:text-zinc-200 text-xs tracking-wider">@{{ tk.username }}</p>
                      <p class="text-[9px] text-surface-400 font-bold font-mono">ID: #{{ tk.tai_khoan_id }}</p>
                    </div>
                  </div>
                </td>

                <td>
                  <p class="text-surface-800 dark:text-zinc-200 font-bold text-xs">{{ tk.ho_ten || tk.ho_ten_kh || '—' }}</p>
                  <p v-if="tk.so_dien_thoai" class="text-[10px] text-surface-400 font-semibold font-mono mt-0.5">{{ tk.so_dien_thoai }}</p>
                </td>

                <td>
                  <button @click="openRoleModal(tk)"
                    class="flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all hover:shadow-sm"
                    :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class"
                    title="Đổi vai trò">
                    {{ tk.ten_vai_tro }}
                    <ChevronDown :size="10" class="opacity-60" />
                  </button>
                </td>

                <td>
                  <p class="text-xs text-surface-500 dark:text-zinc-400 font-semibold">{{ tk.ten_buu_cuc || '—' }}</p>
                </td>

                <td>
                  <span class="badge-trang-thai !text-[10px] !px-2.5 !py-0.5 rounded-lg" :class="trangThaiStyle[tk.trang_thai] || ''">
                    <span class="w-1.5 h-1.5 rounded-full bg-current" />
                    {{ { active: 'Hoạt động', locked: 'Đã khoá', pending: 'Chờ duyệt' }[tk.trang_thai] || tk.trang_thai }}
                  </span>
                </td>

                <td class="text-[10px] text-surface-400 font-semibold font-mono">
                  {{ tk.lan_dang_nhap_cuoi
                      ? new Date(tk.lan_dang_nhap_cuoi).toLocaleString('vi-VN')
                      : 'Chưa đăng nhập' }}
                </td>

                <td>
                  <div class="flex items-center justify-end gap-1 pr-2">
                    <!-- Khoá / Mở khoá -->
                    <button @click="toggleLock(tk)" :disabled="lockLoading === tk.tai_khoan_id"
                      class="flex items-center gap-1 p-2 rounded-xl text-xs font-bold transition-all text-surface-500 hover:bg-surface-200"
                      :class="tk.trang_thai === 'active' ? 'hover:!text-rose-600' : 'hover:!text-emerald-600'"
                      title="Khóa/Kích hoạt">
                      <div v-if="lockLoading === tk.tai_khoan_id" class="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
                      <Lock v-else-if="tk.trang_thai === 'active'" :size="14" />
                      <Unlock v-else :size="14" />
                    </button>

                    <!-- Reset pass -->
                    <button @click="openResetModal(tk)"
                      class="flex items-center gap-1 p-2 rounded-xl text-xs font-bold text-surface-500 hover:bg-surface-200 hover:text-brand-600 transition-all"
                      title="Đặt lại mật khẩu">
                      <KeyRound :size="14" />
                    </button>

                    <!-- Xóa -->
                    <button @click="openDeleteModal(tk)"
                      class="flex items-center gap-1 p-2 rounded-xl text-xs font-bold text-surface-500 hover:bg-rose-50 hover:text-rose-600 transition-all"
                      title="Xóa tài khoản">
                      <X :size="14" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Mobile View -->
          <div class="md:hidden divide-y divide-surface-100 bg-white">
            <div
              v-for="tk in state.list"
              :key="tk.tai_khoan_id"
              class="p-4 space-y-3"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-xl flex items-center justify-center text-xs shrink-0 border"
                    :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class">
                    {{ (roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}
                  </div>
                  <div>
                    <p class="font-mono font-bold text-surface-800 text-xs tracking-wider">@{{ tk.username }}</p>
                    <p class="text-[9px] text-surface-400 font-bold font-mono">ID: #{{ tk.tai_khoan_id }}</p>
                  </div>
                </div>
                
                <span class="badge-trang-thai !text-[9px] !px-2.5 !py-0.5 rounded-lg" :class="trangThaiStyle[tk.trang_thai] || ''">
                  {{ { active: 'Hoạt động', locked: 'Đã khoá', pending: 'Chờ duyệt' }[tk.trang_thai] || tk.trang_thai }}
                </span>
              </div>
              
              <div class="text-xs space-y-1.5 bg-surface-50 p-2.5 rounded-xl border border-surface-200/50">
                <div class="flex justify-between">
                  <span class="text-surface-400 font-medium">Họ & tên:</span>
                  <span class="font-bold text-surface-700">{{ tk.ho_ten || tk.ho_ten_kh || '—' }}</span>
                </div>
                <div v-if="tk.so_dien_thoai" class="flex justify-between">
                  <span class="text-surface-400 font-medium">SĐT:</span>
                  <span class="font-mono font-bold text-surface-700">{{ tk.so_dien_thoai }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-surface-400 font-medium">Bưu cục:</span>
                  <span class="font-bold text-surface-700 dark:text-zinc-300">{{ tk.ten_buu_cuc || '—' }}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-surface-400 font-medium">Vai trò:</span>
                  <button @click="openRoleModal(tk)"
                    class="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold border transition-all"
                    :class="(roleStyle[tk.ma_vai_tro] || roleStyle.KHACH_HANG).class"
                    title="Đổi vai trò">
                    {{ tk.ten_vai_tro }}
                    <ChevronDown :size="8" class="opacity-60" />
                  </button>
                </div>
              </div>
              
              <!-- Actions -->
              <div class="flex items-center justify-end gap-1.5 pt-1.5 border-t border-dashed border-surface-200">
                <!-- Khoá / Mở khoá -->
                <button @click="toggleLock(tk)" :disabled="lockLoading === tk.tai_khoan_id"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-surface-600 border border-surface-200 bg-surface-50 active:bg-surface-100"
                  :class="tk.trang_thai === 'active' ? 'hover:text-rose-600' : 'hover:text-emerald-600'"
                  title="Khóa/Kích hoạt">
                  <div v-if="lockLoading === tk.tai_khoan_id" class="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
                  <template v-else>
                    <Lock v-if="tk.trang_thai === 'active'" :size="13" />
                    <Unlock v-else :size="13" />
                    <span>{{ tk.trang_thai === 'active' ? 'Khóa' : 'Mở' }}</span>
                  </template>
                </button>

                <!-- Reset pass -->
                <button @click="openResetModal(tk)"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-surface-600 border border-surface-200 bg-surface-50 active:bg-surface-100 hover:text-brand-600 transition-all"
                  title="Đặt lại mật khẩu">
                  <KeyRound :size="13" />
                  <span>Reset</span>
                </button>

                <!-- Xóa -->
                <button @click="openDeleteModal(tk)"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 border border-rose-100 bg-rose-50 active:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/25 transition-all"
                  title="Xóa tài khoản">
                  <X :size="13" />
                  <span>Xóa</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <Pagination
          :page="state.page"
          :total-pages="Math.ceil(state.total / state.limit)"
          :total="state.total"
          @change="p => { state.page = p; fetchList() }"
        />
      </div>
    </div>

    <!-- ════ Modal: Tạo tài khoản ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="createModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md" @click.self="createModal = false">
          <div class="card p-0 w-full max-w-lg animate-slide-up overflow-hidden border border-surface-200 shadow-2xl">
            <div class="flex items-center justify-between px-6 py-4.5 border-b border-surface-200 bg-surface-50/50">
              <h2 class="text-sm font-bold uppercase tracking-wider text-surface-800">Tạo tài khoản mới</h2>
              <button @click="createModal = false" class="p-1.5 rounded-lg hover:bg-surface-200 text-surface-400 transition-colors"><X :size="16" /></button>
            </div>
            
            <div class="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <Transition name="fade">
                <div v-if="createError" class="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold">
                  <AlertTriangle :size="14" class="shrink-0" /> {{ createError }}
                </div>
              </Transition>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Username *</label>
                  <input v-model="createForm.username" class="input-base text-xs font-bold font-mono tracking-wider" placeholder="VD: nguyen.van" autocomplete="off" />
                </div>
                
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mật khẩu khởi tạo *</label>
                  <div class="relative">
                    <input v-model="createForm.password" :type="showPass ? 'text' : 'password'" class="input-base text-xs font-semibold pr-10" placeholder="Tối thiểu 6 ký tự" />
                    <button type="button" @click="showPass = !showPass" class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-500">
                      <Eye v-if="!showPass" :size="15" /><EyeOff v-else :size="15" />
                    </button>
                  </div>
                </div>
              </div>

              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Chọn vai trò hệ thống *</label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label v-for="vt in vaiTroList" :key="vt.vai_tro_id"
                    class="flex items-center gap-2.5 p-3 rounded-xl border-2 cursor-pointer text-xs transition-all relative"
                    :class="createForm.vai_tro_id == vt.vai_tro_id
                      ? 'border-brand-500 bg-brand-50/50 font-bold'
                      : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50/50'">
                    <input type="radio" v-model="createForm.vai_tro_id" :value="vt.vai_tro_id" class="sr-only" />
                    <span class="text-base shrink-0">{{ (roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}</span>
                    <span class="font-bold text-surface-700 text-[11px] leading-tight">{{ vt.ten_vai_tro }}</span>
                    <Check v-if="createForm.vai_tro_id == vt.vai_tro_id" :size="12" class="ml-auto text-brand-600 shrink-0" />
                  </label>
                </div>
              </div>

              <!-- Employee fields block -->
              <div v-if="createForm.vai_tro_id && vaiTroList.find(v => v.vai_tro_id == createForm.vai_tro_id)?.ma_vai_tro !== 'KHACH_HANG'" class="space-y-3.5 p-4 bg-brand-50/30 rounded-2xl border border-brand-100/50">
                <p class="text-[10px] font-bold text-brand-700 uppercase tracking-widest flex items-center gap-1">
                  <Info :size="12" /> Thiết lập hồ sơ nhân sự
                </p>
                
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Họ tên nhân viên *</label>
                  <input v-model="createForm.ho_ten" class="input-base text-xs font-semibold" placeholder="VD: Nguyễn Văn A" />
                </div>
                
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div class="space-y-1">
                    <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Số điện thoại</label>
                    <input v-model="createForm.so_dien_thoai" type="tel" class="input-base text-xs font-semibold" placeholder="0901234567" />
                  </div>
                  
                  <div class="space-y-1">
                    <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Bưu cục phụ trách *</label>
                    <select v-model="createForm.buu_cuc_id" class="input-base text-xs font-semibold">
                      <option value="">— Chọn bưu cục —</option>
                      <option v-for="bc in buuCucList" :key="bc.buu_cuc_id" :value="bc.buu_cuc_id">
                        {{ bc.ten_buu_cuc }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Link references mapping -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-surface-200/50">
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mã nhân sự liên kết (nếu có)</label>
                  <select v-model="createForm.nhan_vien_id" class="input-base text-xs font-semibold">
                    <option value="">— Không liên kết —</option>
                    <option v-for="nv in nhanVienList" :key="nv.nv_id" :value="nv.nv_id">{{ nv.ma_nv }} — {{ nv.ho_ten }}</option>
                  </select>
                </div>
                
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mã khách hàng liên kết (nếu có)</label>
                  <input v-model="createForm.khach_hang_id" type="number" class="input-base text-xs font-semibold" placeholder="Ví dụ: 12" />
                </div>
              </div>
            </div>
            
            <div class="flex gap-3 px-6 py-4 border-t border-surface-200 bg-surface-50/50">
              <button @click="createModal = false" class="btn-secondary flex-1 font-bold text-xs !py-3">Hủy</button>
              <button @click="submitCreate" :disabled="createLoading" class="btn-primary flex-1 font-bold text-xs !py-3">
                <span v-if="createLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <Plus v-else :size="14" />
                <span>{{ createLoading ? 'Đang khởi tạo...' : 'Xác nhận tạo mới' }}</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Phân quyền / Đổi vai trò ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="roleModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md" @click.self="roleModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden border border-surface-200 shadow-2xl">
            <div class="flex items-center justify-between px-5 py-4 border-b border-surface-200 bg-surface-50/50">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-surface-800">Điều chỉnh quyền hạn</h2>
                <p class="text-[10px] text-surface-400 font-bold font-mono mt-1">Tài khoản: @{{ roleModal.username }}</p>
              </div>
              <button @click="roleModal.show = false" class="p-1.5 rounded-lg hover:bg-surface-200 text-surface-400 transition-colors"><X :size="16" /></button>
            </div>
            
            <div class="px-5 py-4 space-y-2.5 max-h-[50vh] overflow-y-auto">
              <p class="text-[10px] font-bold text-surface-400 uppercase tracking-widest mb-2">Chọn vai trò hệ thống mới:</p>
              
              <label v-for="vt in vaiTroList" :key="vt.vai_tro_id"
                class="flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all relative"
                :class="roleModal.new_vai_tro_id == vt.vai_tro_id
                  ? 'border-brand-500 bg-brand-50/50'
                  : roleModal.current_vai_tro_id == vt.vai_tro_id
                    ? 'border-surface-300 bg-surface-50'
                    : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50/50'">
                <input type="radio" v-model="roleModal.new_vai_tro_id" :value="vt.vai_tro_id" class="sr-only" />
                
                <span class="w-8 h-8 rounded-lg flex items-center justify-center text-sm border shrink-0" :class="(roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).class">
                  {{ (roleStyle[vt.ma_vai_tro] || roleStyle.KHACH_HANG).icon }}
                </span>
                
                <div class="flex-1 min-w-0">
                  <p class="text-xs font-bold text-surface-800">{{ vt.ten_vai_tro }}</p>
                  <p class="text-[10px] text-surface-400 truncate mt-0.5">{{ vt.mo_ta }}</p>
                </div>
                
                <span v-if="roleModal.current_vai_tro_id == vt.vai_tro_id && roleModal.new_vai_tro_id != vt.vai_tro_id"
                  class="text-[9px] bg-surface-200 text-surface-500 px-2 py-0.5 rounded-lg border font-bold shrink-0">Hiện tại</span>
                <Check v-else-if="roleModal.new_vai_tro_id == vt.vai_tro_id" :size="14" class="text-brand-600 shrink-0" />
              </label>
            </div>
            
            <div class="flex gap-3 px-5 py-4 border-t border-surface-200 bg-surface-50/50">
              <button @click="roleModal.show = false" class="btn-secondary flex-1 font-bold text-xs !py-2.5">Hủy</button>
              <button @click="submitChangeRole"
                :disabled="roleLoading || !roleModal.new_vai_tro_id || roleModal.new_vai_tro_id == roleModal.current_vai_tro_id"
                class="btn-primary flex-1 font-bold text-xs !py-2.5 flex items-center justify-center gap-1.5">
                <span v-if="roleLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <Shield v-else :size="13" />
                <span>Xác nhận</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Reset mật khẩu ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="resetModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md" @click.self="resetModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden border border-surface-200 shadow-2xl">
            <div class="flex items-center justify-between px-5 py-4 border-b border-surface-200 bg-surface-50/50">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-surface-800">Cấp lại mật khẩu</h2>
                <p class="text-[10px] text-surface-400 font-bold font-mono mt-1">Tài khoản: @{{ resetModal.username }}</p>
              </div>
              <button @click="resetModal.show = false" class="p-1.5 rounded-lg hover:bg-surface-200 text-surface-400 transition-colors"><X :size="16" /></button>
            </div>
            
            <div class="px-5 py-5 space-y-4">
              <div class="space-y-1">
                <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mật khẩu mới thay thế</label>
                <div class="relative">
                  <input v-model="resetModal.password" :type="resetModal.showPass ? 'text' : 'password'"
                    class="input-base text-xs font-bold pr-10" placeholder="Nhập tối thiểu 6 ký tự..." @keyup.enter="submitReset" />
                  <button type="button" @click="resetModal.showPass = !resetModal.showPass" class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-500">
                    <Eye v-if="!resetModal.showPass" :size="15" /><EyeOff v-else :size="15" />
                  </button>
                </div>
              </div>
              
              <div class="flex items-start gap-2 p-3 bg-amber-50 border border-amber-100 rounded-xl text-[10px] font-bold text-amber-800">
                <AlertCircle :size="14" class="shrink-0 mt-0.5" />
                <p class="leading-relaxed">Thay đổi này sẽ có hiệu lực ngay lập tức. Người dùng sẽ phải sử dụng mật khẩu mới này ở lượt đăng nhập tiếp theo.</p>
              </div>
            </div>
            
            <div class="flex gap-3 px-5 py-4 border-t border-surface-200 bg-surface-50/50">
              <button @click="resetModal.show = false" class="btn-secondary flex-1 font-bold text-xs !py-2.5">Hủy</button>
              <button @click="submitReset" :disabled="resetLoading" class="btn-primary flex-1 font-bold text-xs !py-2.5 flex items-center justify-center gap-1.5">
                <span v-if="resetLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <KeyRound v-else :size="13" />
                <span>Cập nhật</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ════ Modal: Xóa tài khoản ════ -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="deleteModal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md" @click.self="deleteModal.show = false">
          <div class="card p-0 w-full max-w-sm animate-slide-up overflow-hidden border border-rose-200 shadow-2xl">
            <div class="flex items-center justify-between px-5 py-4 border-b border-rose-200 bg-rose-50/50">
              <div class="flex items-center gap-2.5">
                <div class="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle :size="14" class="text-rose-600" />
                </div>
                <div>
                  <h2 class="text-xs font-bold uppercase tracking-wider text-rose-800">Xóa vĩnh viễn tài khoản</h2>
                  <p class="text-[10px] text-rose-500 font-bold font-mono mt-0.5">@{{ deleteModal.username }}</p>
                </div>
              </div>
              <button @click="deleteModal.show = false" class="p-1.5 rounded-lg hover:bg-rose-100 text-rose-400 transition-colors"><X :size="16" /></button>
            </div>
            
            <div class="px-5 py-5 space-y-3.5">
              <p class="text-xs font-semibold text-surface-600 leading-relaxed">
                Hành động này sẽ thực hiện gỡ bỏ hoàn toàn tài khoản <span class="font-bold text-surface-800">@{{ deleteModal.username }}</span> ra khỏi máy chủ lưu trữ.
              </p>
              <div class="flex items-start gap-2 p-3 bg-rose-50/50 border border-rose-100 rounded-xl text-[10px] font-bold text-rose-700">
                <AlertCircle :size="14" class="shrink-0 mt-0.5" />
                <p class="leading-relaxed">Cảnh báo: Thao tác này là không thể khôi phục lại. Hãy cân nhắc kỹ trước khi quyết định.</p>
              </div>
            </div>
            
            <div class="flex gap-3 px-5 py-4 border-t border-surface-200 bg-surface-50/55">
              <button @click="deleteModal.show = false" class="btn-secondary flex-1 font-bold text-xs !py-2.5">Hủy</button>
              
              <button @click="submitDelete" :disabled="deleteLoading" class="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-rose-100">
                <span v-if="deleteLoading" class="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <X v-else :size="13" />
                <span>Xóa vĩnh viễn</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

  </div>
</template>
