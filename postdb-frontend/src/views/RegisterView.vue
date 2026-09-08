<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/services/api'
import { Package, Eye, EyeOff, AlertCircle, CheckCircle, User, Phone, Mail, MapPin, Lock, ArrowRight, UserPlus } from 'lucide-vue-next'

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
  <div class="min-h-screen bg-background font-body-md text-on-surface overflow-hidden flex flex-col md:flex-row relative">
    
    <!-- Left Side: Visual Experience (Hero) -->
    <section class="hidden md:flex md:w-3/5 lg:w-2/3 relative items-center justify-center overflow-hidden">
      <img alt="Modern Logistics Hub" class="absolute inset-0 w-full h-full object-cover brightness-[0.4]" src="https://lh3.googleusercontent.com/aida-public/AB6AXuArROatb2sJIMWXgeAGkgX77YXSq7ZyP88TXrTgZmTYI6jhQJfcv3TNdxVX_SYRrGJM9xd80XlSUpSBS4zh6nsjwRIWbD6MHn21OH8n7WMb8jOtIQ5lZFGeYpGPtmFf9UMQy7jcpj2dFCqd67iT_6fZ9NKwEHk0WDPGsxy_53p-zwzK7uLtAjEir2bh8Pxs6qG-rJkGx5fZbQZWF9uoSDAVG8btiSVLe8bPAgTj6SQUUU3Oj5uBhs2slOHSWbLi1BDmZvhqF2u8fF4"/>
      
      <!-- Scan line animation overlay -->
      <div class="absolute inset-0 z-10">
        <div class="relative w-full h-full">
          <div class="scan-line absolute left-0 right-0"></div>
        </div>
      </div>
      
      <!-- Glassmorphism Branding Card -->
      <div class="relative z-20 glass-panel p-10 rounded-2xl max-w-lg mx-6 shadow-2xl">
        <div class="flex items-center gap-4 mb-6">
          <div class="bg-brand-indigo p-3 rounded-xl flex items-center justify-center shadow-lg shadow-brand-indigo/30">
            <Package :size="30" class="text-white" />
          </div>
          <div>
            <h1 class="font-headline-lg text-headline-lg text-white tracking-tight leading-none">PostDB</h1>
            <p class="font-label-md text-label-md text-brand-indigo uppercase tracking-widest mt-1.5">Hệ thống vận chuyển thông minh</p>
          </div>
        </div>
        <p class="text-on-surface-variant font-body-md mb-0 leading-relaxed">Nền tảng quản lý vận đơn tinh gọn, chính xác và minh bạch dành cho các đơn vị vận chuyển hiện đại.</p>
      </div>
    </section>

    <!-- Right Side: Register Form -->
    <section class="flex-1 flex flex-col justify-center px-6 py-8 md:px-16 lg:px-20 bg-surface-container-lowest relative z-30 overflow-y-auto max-h-screen animate-fade-in scrollbar-thin">
      
      <!-- Mobile Logo -->
      <div class="md:hidden flex items-center gap-2 mb-8">
        <Package :size="28" class="text-brand-indigo" />
        <span class="font-headline-md text-headline-md text-white font-extrabold">PostDB</span>
      </div>

      <div class="max-w-md w-full mx-auto">
        <div class="mb-6">
          <h2 class="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-1.5 font-semibold">Tạo tài khoản mới</h2>
          <p class="text-on-surface-variant font-body-md text-sm">Điền đầy đủ thông tin để bắt đầu gửi hàng nhanh chóng.</p>
        </div>

        <!-- Error Panel -->
        <Transition name="fade">
          <div v-if="error" class="flex items-center gap-2.5 p-4 mb-5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium shadow-sm">
            <AlertCircle :size="18" class="shrink-0" />
            {{ error }}
          </div>
        </Transition>

        <!-- Success Panel -->
        <Transition name="fade">
          <div v-if="success" class="flex items-center gap-2.5 p-4 mb-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium shadow-sm">
            <CheckCircle :size="18" class="shrink-0" />
            Đăng ký thành công! Đang chuyển hướng sang Đăng nhập...
          </div>
        </Transition>

        <form @submit.prevent="handleRegister" class="space-y-4">
          <!-- Họ tên -->
          <div class="space-y-1.5">
            <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Họ tên *</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                <User :size="16" />
              </div>
              <input
                v-model="form.ho_ten"
                class="block w-full pl-11 pr-4 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                placeholder="Nhập họ tên đầy đủ"
                :disabled="loading"
                required
              />
            </div>
          </div>

          <!-- Grid columns for phone & email -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- Số điện thoại -->
            <div class="space-y-1.5">
              <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Số điện thoại *</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                  <Phone :size="16" />
                </div>
                <input
                  v-model="form.so_dien_thoai"
                  class="block w-full pl-11 pr-4 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                  placeholder="0912345678"
                  type="tel"
                  :disabled="loading"
                  required
                />
              </div>
            </div>

            <!-- Email -->
            <div class="space-y-1.5">
              <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Email</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                  <Mail :size="16" />
                </div>
                <input
                  v-model="form.email"
                  class="block w-full pl-11 pr-4 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                  placeholder="email@example.com"
                  type="email"
                  :disabled="loading"
                />
              </div>
            </div>
          </div>

          <!-- Địa chỉ -->
          <div class="space-y-1.5">
            <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Địa chỉ *</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                <MapPin :size="16" />
              </div>
              <input
                v-model="form.dia_chi"
                class="block w-full pl-11 pr-4 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                placeholder="Số nhà, tên đường, phường/xã..."
                :disabled="loading"
                required
              />
            </div>
          </div>

          <!-- Tên đăng nhập -->
          <div class="space-y-1.5">
            <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Tên đăng nhập *</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                <User :size="16" />
              </div>
              <input
                v-model="form.username"
                class="block w-full pl-11 pr-4 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                placeholder="Tên đăng nhập tài khoản"
                :disabled="loading"
                autocomplete="username"
                required
              />
            </div>
          </div>

          <!-- Grid columns for passwords -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- Mật khẩu -->
            <div class="space-y-1.5">
              <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Mật khẩu *</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                  <Lock :size="16" />
                </div>
                <input
                  v-model="form.password"
                  :type="showPass ? 'text' : 'password'"
                  class="block w-full pl-11 pr-12 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                  placeholder="••••••••"
                  :disabled="loading"
                  required
                />
                <button
                  type="button"
                  @click="showPass = !showPass"
                  class="absolute inset-y-0 right-0 pr-4 flex items-center text-on-surface-variant hover:text-brand-indigo transition-colors"
                  :disabled="loading"
                >
                  <Eye v-if="!showPass" :size="16" />
                  <EyeOff v-else :size="16" />
                </button>
              </div>
            </div>

            <!-- Xác nhận mật khẩu -->
            <div class="space-y-1.5">
              <label class="block font-label-md text-xs text-on-surface-variant uppercase tracking-wider ml-1">Xác nhận lại *</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                  <Lock :size="16" />
                </div>
                <input
                  v-model="form.confirmPassword"
                  :type="showConfirmPass ? 'text' : 'password'"
                  class="block w-full pl-11 pr-12 py-2.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40 text-sm"
                  placeholder="••••••••"
                  :disabled="loading"
                  required
                />
                <button
                  type="button"
                  @click="showConfirmPass = !showConfirmPass"
                  class="absolute inset-y-0 right-0 pr-4 flex items-center text-on-surface-variant hover:text-brand-indigo transition-colors"
                  :disabled="loading"
                >
                  <Eye v-if="!showConfirmPass" :size="16" />
                  <EyeOff v-else :size="16" />
                </button>
              </div>
            </div>
          </div>

          <!-- Submit Button -->
          <button
            :disabled="loading"
            class="w-full py-3.5 px-6 bg-gradient-brand text-white font-semibold text-body-md rounded-xl shadow-lg shadow-brand-indigo/20 hover:shadow-brand-indigo/40 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            type="submit"
          >
            <span v-if="loading" class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <template v-else>
              Đăng ký tài khoản
              <ArrowRight class="group-hover:translate-x-1 transition-transform" :size="16" />
            </template>
          </button>
        </form>

        <p class="text-center text-sm text-on-surface-variant mt-6 font-medium">
          Đã có tài khoản?
          <RouterLink to="/login" class="text-brand-indigo hover:text-primary-fixed-dim font-bold transition-colors">
            Đăng nhập ngay
          </RouterLink>
        </p>
      </div>
    </section>

  </div>
</template>

<style scoped>
.glass-panel {
  background: rgba(11, 19, 38, 0.4);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.scan-line {
  height: 4px;
  background: linear-gradient(to right, transparent, #6366f1, transparent);
  box-shadow: 0 0 15px #6366f1;
  animation: scan 4s ease-in-out infinite;
}
@keyframes scan {
  0%, 100% { top: 15%; opacity: 0.2; }
  50% { top: 85%; opacity: 0.8; }
}
.bg-gradient-brand {
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Custom mini scrollbar for the right form */
.scrollbar-thin::-webkit-scrollbar {
  width: 4px;
}
.scrollbar-thin::-webkit-scrollbar-track {
  background: transparent;
}
.scrollbar-thin::-webkit-scrollbar-thumb {
  background: #2d3449;
  border-radius: 9999px;
}
.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  background: #6366f1;
}
</style>


