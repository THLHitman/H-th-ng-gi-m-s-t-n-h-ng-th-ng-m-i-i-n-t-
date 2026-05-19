<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  Package, ScanLine, Users, BookOpen, LogOut,
  User, ChevronDown, Menu, X, LayoutDashboard
} from 'lucide-vue-next'

const router = useRouter()
const route  = useRoute()
const auth   = useAuthStore()
const sidebarOpen = ref(true)
const userMenuOpen = ref(false)

const navItems = computed(() => {
  const items = [
    { name: 'Đơn hàng',   icon: Package,       to: '/don-hang',  always: true },
    { name: 'Quét mã',    icon: ScanLine,       to: '/quet-ma',   show: auth.canScan },
    { name: 'Tài khoản',  icon: Users,          to: '/tai-khoan', show: auth.isAdmin },
    { name: 'Danh mục',   icon: BookOpen,       to: '/danh-muc',  show: auth.canManage },
  ]
  return items.filter(i => i.always || i.show)
})

const roleColor = computed(() => ({
  ADMIN:      'bg-red-100 text-red-700',
  QUAN_LY:    'bg-purple-100 text-purple-700',
  KHO:        'bg-blue-100 text-blue-700',
  SHIPPER:    'bg-green-100 text-green-700',
  KHACH_HANG: 'bg-gray-100 text-gray-600',
}[auth.role] || 'bg-gray-100 text-gray-600'))

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="flex h-screen overflow-hidden bg-surface-50">

    <!-- ── Sidebar ─────────────────────────────────────── -->
    <aside
      class="flex flex-col bg-white border-r border-surface-200 transition-all duration-200 shrink-0 z-20"
      :class="sidebarOpen ? 'w-64' : 'w-16'"
    >
      <!-- Logo -->
      <div class="flex items-center gap-3 px-4 py-5 border-b border-surface-100">
        <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shrink-0 shadow-sm shadow-brand-200">
          <Package :size="16" class="text-white" />
        </div>
        <Transition name="fade">
          <div v-if="sidebarOpen">
            <p class="font-display font-bold text-slate-900 text-sm leading-tight">PostDB</p>
            <p class="text-[10px] text-slate-400 font-mono">v1.0.0</p>
          </div>
        </Transition>
      </div>

      <!-- Nav -->
      <nav class="flex-1 p-3 space-y-1 overflow-y-auto">
        <router-link
          v-for="item in navItems" :key="item.to"
          :to="item.to"
          class="sidebar-link"
          :class="{ 'active': route.path.startsWith(item.to) }"
        >
          <component :is="item.icon" :size="18" class="shrink-0" />
          <Transition name="fade">
            <span v-if="sidebarOpen" class="truncate">{{ item.name }}</span>
          </Transition>
        </router-link>
      </nav>

      <!-- User -->
      <div class="p-3 border-t border-surface-100">
        <router-link to="/profile" class="sidebar-link">
          <div class="w-7 h-7 rounded-lg bg-brand-100 flex items-center justify-center shrink-0">
            <User :size="14" class="text-brand-600" />
          </div>
          <Transition name="fade">
            <div v-if="sidebarOpen" class="min-w-0">
              <p class="text-xs font-semibold text-slate-700 truncate">{{ auth.user?.ho_ten || auth.user?.username }}</p>
              <span class="text-[10px] font-medium px-1.5 py-0.5 rounded-md" :class="roleColor">{{ auth.user?.ten_vai_tro }}</span>
            </div>
          </Transition>
        </router-link>
      </div>
    </aside>

    <!-- ── Main ───────────────────────────────────────── -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">

      <!-- Topbar -->
      <header class="h-14 bg-white border-b border-surface-200 flex items-center justify-between px-4 shrink-0">
        <button @click="sidebarOpen = !sidebarOpen" class="p-1.5 rounded-lg hover:bg-surface-100 text-slate-500 transition-colors">
          <Menu v-if="!sidebarOpen" :size="18" />
          <X v-else :size="18" />
        </button>
        <div class="flex items-center gap-2">
          <button @click="logout" class="btn-secondary !px-3 !py-1.5 text-xs gap-1.5">
            <LogOut :size="14" /> Đăng xuất
          </button>
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto p-6">
        <router-view v-slot="{ Component }">
          <Transition name="slide" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </router-view>
      </main>
    </div>
  </div>
</template>
