<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/services/api'
import { User, KeyRound, CheckCircle2, AlertCircle } from 'lucide-vue-next'

const auth = useAuthStore()

const passForm = reactive({ mat_khau_cu: '', mat_khau_moi: '', xac_nhan: '' })
const loading = ref(false)
const msg = ref({ type: '', text: '' })

// Địa chỉ khách hàng (chỉ KHACH_HANG mới dùng)
const addressForm = reactive({ dia_chi: '' })
const addressLoading = ref(false)
const addressMsg = ref({ type: '', text: '' })

const roleLabel = {
  ADMIN:      { label: 'Quản trị hệ thống', color: 'bg-red-100 text-red-700' },
  QUAN_LY:    { label: 'Quản lý',           color: 'bg-purple-100 text-purple-700' },
  KHO:        { label: 'Nhân viên kho',     color: 'bg-blue-100 text-blue-700' },
  SHIPPER:    { label: 'Shipper',            color: 'bg-green-100 text-green-700' },
  KHACH_HANG: { label: 'Khách hàng',        color: 'bg-gray-100 text-gray-600' },
}
const role = roleLabel[auth.role] || { label: auth.role, color: 'bg-gray-100 text-gray-600' }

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
  <div class="animate-fade-in max-w-2xl mx-auto">
    <h1 class="page-title mb-6">Hồ sơ cá nhân</h1>

    <!-- User card -->
    <div class="card p-6 mb-4">
      <div class="flex items-center gap-4">
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-md shadow-brand-200">
          <User :size="28" class="text-white" />
        </div>
        <div>
          <h2 class="text-xl font-bold font-display text-slate-900">
            {{ auth.user?.ho_ten || auth.user?.username }}
          </h2>
          <p class="text-slate-500 text-sm font-mono mt-0.5">@{{ auth.user?.username }}</p>
          <span class="inline-block mt-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md" :class="role.color">
            {{ role.label }}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-surface-100">
        <div v-if="auth.user?.so_dien_thoai">
          <p class="text-xs text-slate-400 mb-0.5">Số điện thoại</p>
          <p class="text-sm font-medium text-slate-700">{{ auth.user.so_dien_thoai }}</p>
        </div>
        <div v-if="auth.user?.ten_buu_cuc">
          <p class="text-xs text-slate-400 mb-0.5">Bưu cục</p>
          <p class="text-sm font-medium text-slate-700">{{ auth.user.ten_buu_cuc }}</p>
        </div>
        <div v-if="auth.user?.ten_vi_tri_mo_ta">
          <p class="text-xs text-slate-400 mb-0.5">Vị trí / Tuyến</p>
          <p class="text-sm font-medium text-slate-700">{{ auth.user.ten_vi_tri_mo_ta }}</p>
        </div>
        <div v-if="auth.user?.ma_nv">
          <p class="text-xs text-slate-400 mb-0.5">Mã nhân viên</p>
          <p class="text-sm font-mono font-medium text-slate-700">{{ auth.user.ma_nv }}</p>
        </div>
      </div>
    </div>

    <!-- Đổi mật khẩu -->
    <div class="card p-6">
      <div class="flex items-center gap-2 mb-5">
        <KeyRound :size="18" class="text-slate-400" />
        <h3 class="font-semibold text-slate-800 font-display">Đổi mật khẩu</h3>
      </div>

      <Transition name="fade">
        <div v-if="msg.text" class="flex items-center gap-2 p-3 mb-4 rounded-xl text-sm"
          :class="msg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-100 text-red-600'">
          <CheckCircle2 v-if="msg.type === 'success'" :size="16" class="shrink-0" />
          <AlertCircle  v-else :size="16" class="shrink-0" />
          {{ msg.text }}
        </div>
      </Transition>

      <div class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu hiện tại</label>
          <input v-model="passForm.mat_khau_cu" type="password" class="input-base" placeholder="••••••••" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu mới</label>
          <input v-model="passForm.mat_khau_moi" type="password" class="input-base" placeholder="••••••••" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Xác nhận mật khẩu mới</label>
          <input v-model="passForm.xac_nhan" type="password" class="input-base" placeholder="••••••••"
            @keyup.enter="changePassword" />
        </div>
        <button @click="changePassword" :disabled="loading" class="btn-primary w-full mt-1">
          <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ loading ? 'Đang xử lý...' : 'Cập nhật mật khẩu' }}
        </button>
      </div>
    </div>

    <!-- Cập nhật địa chỉ khách hàng (chỉ KHACH_HANG) -->
    <div v-if="auth.isKhachHang" class="card p-6 mt-4">
      <div class="flex items-center gap-2 mb-5">
        <User :size="18" class="text-slate-400" />
        <h3 class="font-semibold text-slate-800 font-display">Địa chỉ</h3>
      </div>

      <Transition name="fade">
        <div v-if="addressMsg.text" class="flex items-center gap-2 p-3 mb-4 rounded-xl text-sm"
          :class="addressMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-100 text-red-600'">
          <CheckCircle2 v-if="addressMsg.type === 'success'" :size="16" class="shrink-0" />
          <AlertCircle  v-else :size="16" class="shrink-0" />
          {{ addressMsg.text }}
        </div>
      </Transition>

      <div class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Địa chỉ hiện tại</label>
          <textarea v-model="addressForm.dia_chi" rows="3" class="input-base resize-y" placeholder="Nhập địa chỉ nhận hàng chi tiết"></textarea>
          <p class="text-xs text-slate-400 mt-1">Địa chỉ này sẽ được dùng mặc định khi tạo đơn hàng.</p>
        </div>
        <button @click="updateAddress" :disabled="addressLoading" class="btn-primary w-full mt-1">
          <span v-if="addressLoading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ addressLoading ? 'Đang cập nhật...' : 'Lưu địa chỉ' }}
        </button>
      </div>
    </div>
  </div>
</template>
