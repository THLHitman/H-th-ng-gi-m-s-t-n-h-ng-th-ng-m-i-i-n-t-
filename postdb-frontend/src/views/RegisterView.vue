<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/services/api'
import { Package, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-vue-next'

const router = useRouter()

const form = ref({
  ho_ten: '',
  so_dien_thoai: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
  dia_chi: '',
})

const loading = ref(false)
const error = ref('')
const success = ref(false)
const showPass = ref(false)
const showConfirmPass = ref(false)

function validateForm() {
  if (!form.value.ho_ten) return 'Vui lòng nhập họ tên'
  if (form.value.ho_ten.length < 2) return 'Họ tên phải ít nhất 2 ký tự'

  if (!form.value.so_dien_thoai) return 'Vui lòng nhập số điện thoại'
  if (!/^0[0-9]{9}$/.test(form.value.so_dien_thoai)) return 'Số điện thoại không hợp lệ (phải bắt đầu bằng 0 và có 10 chữ số)'

  if (!form.value.username) return 'Vui lòng nhập tên đăng nhập'
  if (form.value.username.length < 3) return 'Tên đăng nhập phải ít nhất 3 ký tự'

  if (!form.value.password) return 'Vui lòng nhập mật khẩu'
  if (form.value.password.length < 6) return 'Mật khẩu phải ít nhất 6 ký tự'

  if (!form.value.confirmPassword) return 'Vui lòng xác nhận mật khẩu'
  if (form.value.password !== form.value.confirmPassword) return 'Mật khẩu xác nhận không khớp'

  if (!form.value.dia_chi) return 'Vui lòng nhập địa chỉ'

  return null
}

async function handleRegister() {
  error.value = ''
  success.value = false

  const validation = validateForm()
  if (validation) {
    error.value = validation
    return
  }

  loading.value = true
  try {
    await authApi.register({
      ho_ten: form.value.ho_ten,
      so_dien_thoai: form.value.so_dien_thoai,
      email: form.value.email,
      username: form.value.username,
      password: form.value.password,
      dia_chi: form.value.dia_chi,
    })

    success.value = true
    error.value = ''

    setTimeout(() => {
      router.push('/login')
    }, 2000)
  } catch (e) {
    error.value = e.response?.data?.message || 'Đăng ký thất bại, vui lòng thử lại'
    success.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-surface-50 via-blue-50/30 to-brand-50/20 flex items-center justify-center p-4">

    <!-- Background pattern -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none">
      <div class="absolute -top-40 -right-40 w-96 h-96 bg-brand-100/40 rounded-full blur-3xl" />
      <div class="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-100/30 rounded-full blur-3xl" />
    </div>

    <div class="relative w-full max-w-2xl animate-slide-up">

      <!-- Header -->
      <div class="text-center mb-8">
        <div class="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 items-center justify-center mb-4 shadow-lg shadow-brand-200">
          <Package :size="26" class="text-white" />
        </div>
        <h1 class="text-3xl font-bold font-display text-slate-900">PostDB</h1>
        <p class="text-slate-500 mt-1 text-sm">Tạo tài khoản khách hàng</p>
      </div>

      <!-- Card -->
      <div class="card p-8">
        <h2 class="text-xl font-semibold font-display text-slate-800 mb-6">Đăng ký tài khoản</h2>

        <!-- Error -->
        <Transition name="fade">
          <div v-if="error" class="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">
            <AlertCircle :size="16" class="shrink-0" />
            {{ error }}
          </div>
        </Transition>

        <!-- Success -->
        <Transition name="fade">
          <div v-if="success" class="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
            <CheckCircle :size="16" class="shrink-0" />
            Đăng ký thành công! Đang chuyển hướng đến trang đăng nhập...
          </div>
        </Transition>

        <form @submit.prevent="handleRegister" class="space-y-4">

          <!-- Họ tên -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Họ tên *</label>
            <input
              v-model="form.ho_ten"
              class="input-base"
              placeholder="Nhập họ tên đầy đủ"
              :disabled="loading"
            />
          </div>

          <!-- Số điện thoại -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Số điện thoại *</label>
            <input
              v-model="form.so_dien_thoai"
              class="input-base"
              placeholder="0912345678"
              type="tel"
              :disabled="loading"
            />
          </div>

          <!-- Email -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <input
              v-model="form.email"
              class="input-base"
              placeholder="email@example.com"
              type="email"
              :disabled="loading"
            />
          </div>

          <!-- Địa chỉ -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Địa chỉ *</label>
            <input
              v-model="form.dia_chi"
              class="input-base"
              placeholder="Nhập địa chỉ"
              :disabled="loading"
            />
          </div>

          <!-- Tên đăng nhập -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Tên đăng nhập *</label>
            <input
              v-model="form.username"
              class="input-base"
              placeholder="username"
              :disabled="loading"
              autocomplete="username"
            />
          </div>

          <!-- Mật khẩu -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu *</label>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPass ? 'text' : 'password'"
                class="input-base pr-10"
                placeholder="••••••••"
                :disabled="loading"
              />
              <button type="button" @click="showPass = !showPass"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                :disabled="loading">
                <Eye v-if="!showPass" :size="16" />
                <EyeOff v-else :size="16" />
              </button>
            </div>
          </div>

          <!-- Xác nhận mật khẩu -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Xác nhận mật khẩu *</label>
            <div class="relative">
              <input
                v-model="form.confirmPassword"
                :type="showConfirmPass ? 'text' : 'password'"
                class="input-base pr-10"
                placeholder="••••••••"
                :disabled="loading"
              />
              <button type="button" @click="showConfirmPass = !showConfirmPass"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                :disabled="loading">
                <Eye v-if="!showConfirmPass" :size="16" />
                <EyeOff v-else :size="16" />
              </button>
            </div>
          </div>

          <button type="submit" class="btn-primary w-full mt-6" :disabled="loading">
            <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {{ loading ? 'Đang đăng ký...' : 'Đăng ký' }}
          </button>
        </form>

        <!-- Link đăng nhập -->
        <p class="text-center text-sm text-slate-600 mt-6">
          Đã có tài khoản?
          <RouterLink to="/login" class="text-brand-600 hover:text-brand-700 font-medium">
            Đăng nhập
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-slide-up {
  animation: slide-up 0.4s ease-out;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
