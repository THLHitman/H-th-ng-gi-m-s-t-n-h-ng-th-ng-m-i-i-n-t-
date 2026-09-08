import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  { path: '/login', name: 'Login',      component: () => import('@/views/LoginView.vue'),       meta: { public: true } },
  { path: '/register', name: 'Register', component: () => import('@/views/RegisterView.vue'),   meta: { public: true } },
  { path: '/tra-cuu', name: 'TraCuu', component: () => import('@/views/TraCuuDonView.vue'),   meta: { public: true } },
  {
    path: '/', component: () => import('@/components/layout/AppLayout.vue'),
    children: [
      { path: '',         redirect: '/don-hang' },
      { path: 'don-hang', name: 'DonHang',   component: () => import('@/views/DonHangView.vue') },
      { path: 'don-hang/tao', name: 'TaoDonHang', component: () => import('@/views/TaoDonHangView.vue'), meta: { roles: ['KHACH_HANG'] } },
      { path: 'don-hang/:ma', name: 'DonHangDetail', component: () => import('@/views/DonHangDetailView.vue') },
      { path: 'quet-ma',  name: 'QuetMa',    component: () => import('@/views/QuetMaView.vue'),   meta: { roles: ['ADMIN','KHO','SHIPPER'] } },
      { path: 'giam-sat-dong-goi', name: 'GiamSatDongGoi', component: () => import('@/views/GiamSatDongGoiView.vue'), meta: { roles: ['ADMIN','KHACH_HANG'] } },
      { path: 'tai-khoan',name: 'TaiKhoan',  component: () => import('@/views/TaiKhoanView.vue'), meta: { roles: ['ADMIN'] } },
      { path: 'danh-muc', name: 'DanhMuc',   component: () => import('@/views/DanhMucView.vue'),  meta: { roles: ['ADMIN','QUAN_LY'] } },
      { path: 'danh-muc/them-buu-cuc', name: 'ThemBuuCuc', component: () => import('@/views/ThemBuuCucView.vue'), meta: { roles: ['ADMIN'] } },
      { path: 'profile',  name: 'Profile',   component: () => import('@/views/ProfileView.vue') },
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isLoggedIn) return '/login'
  if (to.path === '/login' && auth.isLoggedIn) return '/'
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) return '/'
})

export default router
