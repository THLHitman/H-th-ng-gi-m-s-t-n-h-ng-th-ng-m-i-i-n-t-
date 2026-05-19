<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Package, Eye, EyeOff, AlertCircle } from 'lucide-vue-next'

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
  <div class="min-h-screen bg-gradient-to-br from-surface-50 via-blue-50/30 to-brand-50/20 flex items-center justify-center p-4">

    <!-- Background pattern -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none">
      <div class="absolute -top-40 -right-40 w-96 h-96 bg-brand-100/40 rounded-full blur-3xl" />
      <div class="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-100/30 rounded-full blur-3xl" />
    </div>

    <div class="relative w-full max-w-md animate-slide-up">

      <!-- Header -->
      <div class="text-center mb-8">
        <div class="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 items-center justify-center mb-4 shadow-lg shadow-brand-200">
          <Package :size="26" class="text-white" />
        </div>
        <h1 class="text-3xl font-bold font-display text-slate-900">PostDB</h1>
        <p class="text-slate-500 mt-1 text-sm">Hệ thống quản lý đơn hàng</p>
      </div>

      <!-- Card -->
      <div class="card p-8">
        <h2 class="text-xl font-semibold font-display text-slate-800 mb-6">Đăng nhập</h2>

        <!-- Error -->
        <Transition name="fade">
          <div v-if="error" class="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">
            <AlertCircle :size="16" class="shrink-0" />
            {{ error }}
          </div>
        </Transition>

        <form @submit.prevent="handleLogin" class="space-y-4">
          <!-- Username -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Tên đăng nhập</label>
            <input
              v-model="form.username"
              class="input-base"
              placeholder="username"
              autocomplete="username"
            />
          </div>

          <!-- Password -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu</label>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPass ? 'text' : 'password'"
                class="input-base pr-10"
                placeholder="••••••••"
                autocomplete="current-password"
              />
              <button type="button" @click="showPass = !showPass"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <Eye v-if="!showPass" :size="16" />
                <EyeOff v-else :size="16" />
              </button>
            </div>
          </div>

          <button type="submit" class="btn-primary w-full mt-2" :disabled="loading">
            <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {{ loading ? 'Đang đăng nhập...' : 'Đăng nhập' }}
          </button>
        </form>

        <!-- Link đăng ký -->
        <p class="text-center text-sm text-slate-600 mt-6">
          Chưa có tài khoản?
          <RouterLink to="/register" class="text-brand-600 hover:text-brand-700 font-medium">
            Đăng ký
          </RouterLink>
        </p>

        <!-- Hoặc tra cứu đơn hàng -->
        <div class="mt-6 pt-6 border-t border-slate-200">
          <p class="text-center text-xs text-slate-500 mb-3">Hoặc tra cứu đơn hàng của bạn</p>
          <RouterLink
            to="/tra-cuu"
            class="block w-full text-center px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm transition"
          >
            Tra cứu đơn hàng
          </RouterLink>
        </div>
      </div>

      <p class="text-center text-xs text-slate-400 mt-6">PostDB v1.0 — QĐ 19/2025/QĐ-TTg</p>
    </div>
  </div>
</template>
