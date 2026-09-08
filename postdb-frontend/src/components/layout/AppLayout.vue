<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  Package, ScanLine, Users, BookOpen, LogOut,
  User, ChevronDown, Menu, X, Sun, Moon, Camera
} from 'lucide-vue-next'

const router = useRouter()
const route  = useRoute()
const auth   = useAuthStore()

const isMobile = ref(false)
const sidebarOpen = ref(true)

function checkScreenSize() {
  isMobile.value = window.innerWidth < 768
  if (isMobile.value) {
    sidebarOpen.value = false
  } else {
    sidebarOpen.value = true
  }
}

const isDark = ref(false)

onMounted(() => {
  checkScreenSize()
  window.addEventListener('resize', checkScreenSize)
  isDark.value = document.documentElement.classList.contains('dark')
})

function toggleTheme() {
  isDark.value = !isDark.value
  if (isDark.value) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
}

onUnmounted(() => {
  window.removeEventListener('resize', checkScreenSize)
})

watch(() => route.path, () => {
  if (isMobile.value) {
    sidebarOpen.value = false
  }
})

const navItems = computed(() => {
  const items = [
    { name: 'Đơn hàng',   icon: Package,       to: '/don-hang',  always: true },
    { name: 'Quét mã',    icon: ScanLine,       to: '/quet-ma',   show: auth.canScan },
    { name: 'Giám sát đóng gói', icon: Camera, to: '/giam-sat-dong-goi', show: auth.isKhachHang || auth.isAdmin },
    { name: 'Tài khoản',  icon: Users,          to: '/tai-khoan', show: auth.isAdmin },
    { name: 'Danh mục',   icon: BookOpen,       to: '/danh-muc',  show: auth.canManage },
  ]
  return items.filter(i => i.always || i.show)
})

const roleColor = computed(() => ({
  ADMIN:      'bg-red-50 text-red-600 border border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/25',
  QUAN_LY:    'bg-purple-50 text-purple-600 border border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25',
  KHO:        'bg-blue-50 text-blue-600 border border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/25',
  SHIPPER:    'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25',
  KHACH_HANG: 'bg-zinc-100 text-zinc-600 border border-zinc-200/40 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
}[auth.role] || 'bg-zinc-100 text-zinc-600'))

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-dim relative">

    <!-- Backdrop overlay on mobile -->
    <Transition name="fade">
      <div 
        v-if="isMobile && sidebarOpen" 
        @click="sidebarOpen = false" 
        class="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
      />
    </Transition>

    <!-- ── Sidebar ─────────────────────────────────────── -->
    <aside
      class="flex flex-col bg-white dark:bg-surface-container/70 dark:backdrop-blur-lg border-r border-surface-200/60 dark:border-outline-variant/20 transition-all duration-300 shrink-0 z-50 shadow-sm"
      :class="[
        isMobile 
          ? 'fixed inset-y-0 left-0 w-64 transform ' + (sidebarOpen ? 'translate-x-0' : '-translate-x-full') 
          : 'relative ' + (sidebarOpen ? 'w-64' : 'w-20')
      ]"
    >
      <!-- Logo -->
      <div class="flex items-center gap-3 px-5 py-6 border-b border-surface-100 dark:border-outline-variant/10">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 dark:from-brand-indigo dark:to-brand-indigo flex items-center justify-center shrink-0 shadow-md shadow-brand-100 hover:rotate-6 transition-transform duration-300">
          <Package :size="18" class="text-white" />
        </div>
        <Transition name="fade">
          <div v-if="sidebarOpen || isMobile" class="min-w-0">
            <p class="font-display font-extrabold text-surface-900 dark:text-primary text-base leading-tight tracking-tight">PostDB</p>
            <p class="text-[10px] text-surface-400 dark:text-on-surface-variant font-mono tracking-wider">v1.0.0</p>
          </div>
        </Transition>
      </div>

      <!-- Nav -->
      <nav class="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <router-link
          v-for="item in navItems" :key="item.to"
          :to="item.to"
          class="sidebar-link group"
          :class="{ 'active': route.path.startsWith(item.to) }"
        >
          <component :is="item.icon" :size="18" class="shrink-0 group-hover:scale-110 transition-transform" />
          <Transition name="fade">
            <span v-if="sidebarOpen || isMobile" class="truncate font-semibold tracking-tight">{{ item.name }}</span>
          </Transition>
        </router-link>
      </nav>

      <!-- User Profile Card -->
      <div class="p-4 border-t border-surface-100 dark:border-outline-variant/10">
        <router-link to="/profile" class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-50 dark:hover:bg-surface-container-high/40 transition-all duration-200">
          <div class="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-indigo/10 flex items-center justify-center shrink-0 text-brand-600 dark:text-brand-indigo shadow-sm">
            <User :size="16" />
          </div>
          <Transition name="fade">
            <div v-if="sidebarOpen || isMobile" class="min-w-0 flex-1">
              <p class="text-xs font-bold text-surface-800 dark:text-on-surface truncate leading-snug">{{ auth.user?.ho_ten || auth.user?.username }}</p>
              <span class="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-md mt-0.5" :class="roleColor">
                {{ auth.user?.ten_vai_tro }}
              </span>
            </div>
          </Transition>
        </router-link>
      </div>
    </aside>

    <!-- ── Main ───────────────────────────────────────── -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">

      <!-- Topbar -->
      <header class="h-16 bg-white/80 dark:bg-surface/80 backdrop-blur-md border-b border-surface-200/60 dark:border-outline-variant/20 flex items-center justify-between px-6 shrink-0 z-10">
        <button @click="sidebarOpen = !sidebarOpen" class="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-primary/10 text-surface-500 dark:text-primary hover:text-surface-800 transition-colors shadow-sm bg-surface-50 dark:bg-surface-container-low/50 border border-surface-200/40 dark:border-outline-variant/20">
          <Menu v-if="!sidebarOpen" :size="18" />
          <X v-else :size="18" />
        </button>
        <div class="flex items-center gap-2">
          <button @click="toggleTheme" class="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-primary/10 text-surface-500 dark:text-primary transition-colors bg-surface-50 dark:bg-surface-container-low/50 border border-surface-200/40 dark:border-outline-variant/20 flex items-center justify-center" :title="isDark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'">
            <Sun v-if="isDark" :size="14" />
            <Moon v-else :size="14" />
          </button>
          <button @click="logout" class="btn-secondary !px-4 !py-2 text-xs gap-1.5 rounded-xl font-bold">
            <LogOut :size="13" /> Đăng xuất
          </button>
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <router-view v-slot="{ Component }">
          <Transition name="slide" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </router-view>
      </main>
    </div>
  </div>
</template>


