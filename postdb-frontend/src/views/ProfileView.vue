<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/services/api'
import { User, KeyRound, CheckCircle2, AlertCircle, Phone, Building2, ShieldAlert, MapPin, Eye, EyeOff } from 'lucide-vue-next'

const auth = useAuthStore()

const passForm = reactive({ mat_khau_cu: '', mat_khau_moi: '', xac_nhan: '' })
const showPass1 = ref(false)
const showPass2 = ref(false)
const showPass3 = ref(false)
const loading = ref(false)
const msg = ref({ type: '', text: '' })

// Địa chỉ khách hàng (chỉ KHACH_HANG mới dùng)
const addressForm = reactive({ dia_chi: '' })
const addressLoading = ref(false)
const addressMsg = ref({ type: '', text: '' })

const roleLabel = {
  ADMIN:      { label: 'Quản trị hệ thống', color: 'bg-red-50 text-red-600 border border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/25' },
  QUAN_LY:    { label: 'Quản lý bưu cục',   color: 'bg-purple-50 text-purple-600 border border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25' },
  KHO:        { label: 'Nhân viên kho',     color: 'bg-blue-50 text-blue-600 border border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/25' },
  SHIPPER:    { label: 'Shipper giao phát',  color: 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25' },
  KHACH_HANG: { label: 'Khách hàng',        color: 'bg-zinc-100 text-zinc-600 border border-zinc-200/40 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700' },
}
const role = roleLabel[auth.role] || { label: auth.role, color: 'bg-zinc-100 text-zinc-600 border border-zinc-200/40 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700' }

onMounted(() => {
  if (auth.user?.dia_chi_kh) {
    addressForm.dia_chi = auth.user.dia_chi_kh
  }
})

async function changePassword() {
  if (passForm.mat_khau_moi !== passForm.xac_nhan) {
    msg.value = { type: 'error', text: 'Mật khẩu xác nhận không khớp' }
    return
  }
  loading.value = true
  msg.value = { type: '', text: '' }
  try {
    await authApi.changePassword({ mat_khau_cu: passForm.mat_khau_cu, mat_khau_moi: passForm.mat_khau_moi })
    msg.value = { type: 'success', text: 'Đổi mật khẩu thành công!' }
    Object.assign(passForm, { mat_khau_cu: '', mat_khau_moi: '', xac_nhan: '' })
  } catch (e) {
    msg.value = { type: 'error', text: e.response?.data?.message || 'Đổi mật khẩu thất bại' }
  } finally {
    loading.value = false
  }
}

async function updateAddress() {
  if (!auth.isKhachHang) {
    addressMsg.value = { type: 'error', text: 'Chỉ khách hàng mới được phép cập nhật địa chỉ' }
    return
  }

  if (!addressForm.dia_chi || !addressForm.dia_chi.trim()) {
    addressMsg.value = { type: 'error', text: 'Địa chỉ không được để trống' }
    return
  }

  addressLoading.value = true
  addressMsg.value = { type: '', text: '' }
  try {
    await authApi.updateAddress({ dia_chi: addressForm.dia_chi.trim() })
    await auth.fetchProfile()
    addressMsg.value = { type: 'success', text: 'Cập nhật địa chỉ thành công!' }
  } catch (e) {
    addressMsg.value = { type: 'error', text: e.response?.data?.message || 'Cập nhật địa chỉ thất bại' }
  } finally {
    addressLoading.value = false
  }
}
</script>

<template>
  <div class="animate-fade-in max-w-2xl mx-auto space-y-6">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Hồ sơ cá nhân</h1>
        <p class="text-sm text-surface-500 mt-1 font-semibold">Quản lý bảo mật tài khoản & thông tin cá nhân</p>
      </div>
    </div>

    <!-- User Information Card -->
    <div class="card p-6 sm:p-8 space-y-6 relative overflow-hidden">
      <!-- Background decorative glow -->
      <div class="absolute top-0 right-0 w-32 h-32 bg-brand-200/20 rounded-full blur-3xl pointer-events-none" />
      
      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div class="w-18 h-18 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-100 shrink-0">
          <User :size="30" class="text-white" />
        </div>
        
        <div class="space-y-1.5 flex-1">
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="text-lg font-bold text-surface-900 dark:text-zinc-100 leading-none">
              {{ auth.user?.ho_ten || auth.user?.username }}
            </h2>
            <span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-lg border uppercase tracking-wider" :class="role.color">
              {{ role.label }}
            </span>
          </div>
          <p class="text-surface-400 text-xs font-bold font-mono">@{{ auth.user?.username }}</p>
        </div>
      </div>

      <!-- Quick meta details -->
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-5 border-t border-surface-200/50">
        <div v-if="auth.user?.so_dien_thoai" class="bg-surface-50 p-3 rounded-xl border border-surface-200/30">
          <p class="text-[10px] font-bold text-surface-400 uppercase tracking-widest flex items-center gap-1">
            <Phone :size="11" class="text-brand-500" /> Số điện thoại
          </p>
          <p class="text-xs font-bold text-surface-700 mt-1">{{ auth.user.so_dien_thoai }}</p>
        </div>
        
        <div v-if="auth.user?.ten_buu_cuc" class="bg-surface-50 p-3 rounded-xl border border-surface-200/30">
          <p class="text-[10px] font-bold text-surface-400 uppercase tracking-widest flex items-center gap-1">
            <Building2 :size="11" class="text-brand-500" /> Bưu cục trực thuộc
          </p>
          <p class="text-xs font-bold text-surface-700 mt-1">{{ auth.user.ten_buu_cuc }}</p>
        </div>
        
        <div v-if="auth.user?.ma_nv" class="bg-surface-50 p-3 rounded-xl border border-surface-200/30">
          <p class="text-[10px] font-bold text-surface-400 uppercase tracking-widest flex items-center gap-1">
            <ShieldAlert :size="11" class="text-brand-500" /> Mã nhân sự
          </p>
          <p class="text-xs font-bold text-surface-700 mt-1 font-mono uppercase tracking-wider">{{ auth.user.ma_nv }}</p>
        </div>
      </div>
    </div>

    <!-- Cập nhật địa chỉ khách hàng (chỉ KHACH_HANG) -->
    <div v-if="auth.isKhachHang" class="card p-6 sm:p-8 space-y-5">
      <div class="flex items-center gap-2 border-b border-surface-200/50 pb-3">
        <MapPin :size="16" class="text-brand-500" />
        <h3 class="font-bold text-surface-800 text-sm uppercase tracking-wider">Địa chỉ giao nhận hàng</h3>
      </div>

      <Transition name="fade">
        <div v-if="addressMsg.text" class="flex items-center gap-2 p-3 rounded-xl text-xs font-bold border"
          :class="addressMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'">
          <CheckCircle2 v-if="addressMsg.type === 'success'" :size="14" class="shrink-0" />
          <AlertCircle  v-else :size="14" class="shrink-0" />
          {{ addressMsg.text }}
        </div>
      </Transition>

      <div class="space-y-4">
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Địa chỉ chi tiết hiện tại</label>
          <textarea v-model="addressForm.dia_chi" rows="3" class="input-base resize-none text-xs font-semibold leading-relaxed" placeholder="Nhập địa chỉ nhà riêng, ngõ/ngách, phường xã cụ thể..."></textarea>
          <p class="text-[10px] font-medium text-surface-400">Địa chỉ này sẽ được điền tự động khi bạn tạo vận đơn mới.</p>
        </div>
        
        <button
          @click="updateAddress"
          :disabled="addressLoading"
          class="btn-primary w-full !py-3 text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
        >
          <span v-if="addressLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ addressLoading ? 'Đang lưu địa chỉ...' : 'Lưu cập nhật địa chỉ' }}
        </button>
      </div>
    </div>

    <!-- Đổi mật khẩu tài khoản -->
    <div class="card p-6 sm:p-8 space-y-5">
      <div class="flex items-center gap-2 border-b border-surface-200/50 pb-3">
        <KeyRound :size="16" class="text-brand-500" />
        <h3 class="font-bold text-surface-800 text-sm uppercase tracking-wider">Thay đổi mật khẩu</h3>
      </div>

      <Transition name="fade">
        <div v-if="msg.text" class="flex items-center gap-2 p-3 rounded-xl text-xs font-bold border"
          :class="msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'">
          <CheckCircle2 v-if="msg.type === 'success'" :size="14" class="shrink-0" />
          <AlertCircle  v-else :size="14" class="shrink-0" />
          {{ msg.text }}
        </div>
      </Transition>

      <div class="space-y-4">
        <!-- Mật khẩu cũ -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mật khẩu hiện tại</label>
          <div class="relative">
            <input
              v-model="passForm.mat_khau_cu"
              :type="showPass1 ? 'text' : 'password'"
              class="input-base text-xs font-semibold pr-10"
              placeholder="Nhập mật khẩu đang sử dụng"
            />
            <button type="button" @click="showPass1 = !showPass1" class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-500">
              <Eye v-if="showPass1" :size="16" />
              <EyeOff v-else :size="16" />
            </button>
          </div>
        </div>

        <!-- Mật khẩu mới -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Mật khẩu mới</label>
          <div class="relative">
            <input
              v-model="passForm.mat_khau_moi"
              :type="showPass2 ? 'text' : 'password'"
              class="input-base text-xs font-semibold pr-10"
              placeholder="Tối thiểu 6 ký tự bảo mật"
            />
            <button type="button" @click="showPass2 = !showPass2" class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-500">
              <Eye v-if="showPass2" :size="16" />
              <EyeOff v-else :size="16" />
            </button>
          </div>
        </div>

        <!-- Xác nhận mật khẩu mới -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Xác nhận mật khẩu mới</label>
          <div class="relative">
            <input
              v-model="passForm.xac_nhan"
              :type="showPass3 ? 'text' : 'password'"
              class="input-base text-xs font-semibold pr-10"
              placeholder="Nhập lại mật khẩu mới"
              @keyup.enter="changePassword"
            />
            <button type="button" @click="showPass3 = !showPass3" class="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-500">
              <Eye v-if="showPass3" :size="16" />
              <EyeOff v-else :size="16" />
            </button>
          </div>
        </div>

        <button
          @click="changePassword"
          :disabled="loading"
          class="btn-primary w-full !py-3 text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
        >
          <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ loading ? 'Đang thực hiện đổi...' : 'Xác nhận đổi mật khẩu' }}
        </button>
      </div>
    </div>
  </div>
</template>
