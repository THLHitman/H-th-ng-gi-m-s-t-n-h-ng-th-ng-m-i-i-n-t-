<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Package, Eye, EyeOff, AlertCircle, User, Lock, Search, UserPlus, ArrowRight } from 'lucide-vue-next'

const router = useRouter()
const auth   = useAuthStore()

const form     = ref({ username: '', password: '' })
const loading  = ref(false)
const error    = ref('')
const showPass = ref(false)

async function handleLogin() {
  if (!form.value.username || !form.value.password) {
    error.value = 'Vui lòng nhập đầy đủ thông tin'
    return
  }
  loading.value = true
  error.value   = ''
  try {
    await auth.login(form.value.username, form.value.password)
    router.push('/')
  } catch (e) {
    error.value = e.response?.data?.message || 'Đăng nhập thất bại'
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

    <!-- Right Side: Login Form -->
    <section class="flex-1 flex flex-col justify-center px-6 py-12 md:px-16 lg:px-24 bg-surface-container-lowest relative z-30 animate-fade-in">
      
      <!-- Mobile Logo -->
      <div class="md:hidden flex items-center gap-2 mb-10">
        <Package :size="28" class="text-brand-indigo" />
        <span class="font-headline-md text-headline-md text-white font-extrabold">PostDB</span>
      </div>

      <div class="max-w-md w-full mx-auto">
        <div class="mb-10">
          <h2 class="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2 font-semibold">Chào mừng trở lại</h2>
          <p class="text-on-surface-variant font-body-md">Vui lòng đăng nhập để quản lý đơn hàng của bạn.</p>
        </div>

        <!-- Error Panel -->
        <Transition name="fade">
          <div v-if="error" class="flex items-center gap-2.5 p-4 mb-5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium shadow-sm">
            <AlertCircle :size="18" class="shrink-0" />
            {{ error }}
          </div>
        </Transition>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- Username Field -->
          <div class="space-y-2">
            <label class="block font-label-md text-label-md text-on-surface-variant uppercase tracking-wider ml-1" for="username">Tên đăng nhập</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                <User :size="18" />
              </div>
              <input
                v-model="form.username"
                class="block w-full pl-11 pr-4 py-3.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40"
                id="username"
                placeholder="Nhập tên đăng nhập hoặc email"
                type="text"
                autocomplete="username"
                required
              />
            </div>
          </div>

          <!-- Password Field -->
          <div class="space-y-2">
            <label class="block font-label-md text-label-md text-on-surface-variant uppercase tracking-wider ml-1" for="password">Mật khẩu</label>
            <div class="relative group">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-on-surface-variant group-focus-within:text-brand-indigo transition-colors">
                <Lock :size="18" />
              </div>
              <input
                v-model="form.password"
                :type="showPass ? 'text' : 'password'"
                class="block w-full pl-11 pr-12 py-3.5 bg-surface-container border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:bg-surface-container-high transition-all text-on-surface placeholder-on-surface-variant/40"
                id="password"
                placeholder="••••••••"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                @click="showPass = !showPass"
                class="absolute inset-y-0 right-0 pr-4 flex items-center text-on-surface-variant hover:text-brand-indigo transition-colors"
              >
                <Eye v-if="!showPass" :size="18" />
                <EyeOff v-else :size="18" />
              </button>
            </div>
          </div>

          <!-- Submit Button -->
          <button
            :disabled="loading"
            class="w-full py-4 px-6 bg-gradient-brand text-white font-semibold text-body-lg rounded-xl shadow-lg shadow-brand-indigo/20 hover:shadow-brand-indigo/40 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            type="submit"
          >
            <span v-if="loading" class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <template v-else>
              Đăng nhập
              <ArrowRight class="group-hover:translate-x-1 transition-transform" :size="18" />
            </template>
          </button>
        </form>

        <!-- Navigation Links -->
        <div class="mt-10 space-y-6">
          <div class="relative flex items-center py-4">
            <div class="flex-grow border-t border-outline-variant/20"></div>
            <span class="flex-shrink mx-4 text-on-surface-variant font-label-md text-[10px] uppercase tracking-widest">Hoặc</span>
            <div class="flex-grow border-t border-outline-variant/20"></div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <RouterLink to="/register" class="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-outline-variant/30 hover:bg-surface-container-high hover:border-brand-indigo/30 transition-all group">
              <UserPlus class="text-brand-indigo text-xl group-hover:scale-110 transition-transform" :size="16" />
              <span class="text-body-sm font-semibold text-on-surface">Đăng ký ngay</span>
            </RouterLink>
            <RouterLink to="/tra-cuu" class="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-outline-variant/30 hover:bg-surface-container-high hover:border-brand-indigo/30 transition-all group">
              <Search class="text-brand-indigo text-xl group-hover:scale-110 transition-transform" :size="16" />
              <span class="text-body-sm font-semibold text-on-surface">Tra cứu đơn</span>
            </RouterLink>
          </div>
        </div>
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
</style>


