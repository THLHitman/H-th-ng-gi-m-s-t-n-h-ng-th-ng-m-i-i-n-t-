<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { donHangApi, danhMucApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import Pagination  from '@/components/shared/Pagination.vue'
import { Search, Plus, Filter, Package, RefreshCw, Layers, Calendar, MapPin, ChevronRight } from 'lucide-vue-next'

const router = useRouter()
const auth   = useAuthStore()

const state = reactive({
  list: [], total: 0, loading: false,
  page: 1, limit: 20,
})
const filters = reactive({ keyword: '', trang_thai: '', ma_tinh: '' })
const tinhList = ref([])

const TRANG_THAI_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'CHO_LAY',        label: '📥 Chờ lấy' },
  { value: 'DANG_LAY',       label: '🛵 Đang lấy' },
  { value: 'DA_LAY',         label: '📦 Đã lấy' },
  { value: 'TAI_KHO',        label: '🏢 Tại kho' },
  { value: 'DANG_VAN_CHUYEN',label: '🚚 Đang vận chuyển' },
  { value: 'TAI_KHO_PHAT',   label: '🏬 Kho phát' },
  { value: 'DANG_PHAT',      label: '🛵 Đang phát' },
  { value: 'DA_GIAO',        label: '✅ Đã giao' },
  { value: 'GIAO_THAT_BAI',  label: '❌ Thất bại' },
  { value: 'HOAN_HANG',      label: '↩️ Hoàn hàng' },
]

const SERVICE_MAP = {
  HOA_TOC:   { label: 'Hỏa tốc',   class: 'bg-red-50 text-red-600 border border-red-200/50 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' },
  NHANH:     { label: 'Nhanh',     class: 'bg-brand-50 text-brand-600 border border-brand-200/50 dark:bg-brand-indigo/10 dark:text-primary dark:border-brand-indigo/20' },
  TIET_KIEM: { label: 'Tiết kiệm', class: 'bg-emerald-50 text-emerald-600 border border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' },
}

async function fetchList() {
  state.loading = true
  try {
    const params = { page: state.page, limit: state.limit }
    if (filters.keyword)    params.keyword    = filters.keyword
    if (filters.trang_thai) params.trang_thai = filters.trang_thai
    if (filters.ma_tinh)    params.ma_tinh    = filters.ma_tinh
    const { data } = await donHangApi.list(params)
    state.list  = data.data
    state.total = data.pagination.total
  } finally {
    state.loading = false
  }
}

let searchTimer
function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { state.page = 1; fetchList() }, 400)
}

watch([() => filters.trang_thai, () => filters.ma_tinh], () => { state.page = 1; fetchList() })

function changePage(p) { state.page = p; fetchList() }

const isDispatching = ref(false)
const dispatchMessage = ref('')

async function autoDispatch() {
  if (isDispatching.value) return
  isDispatching.value = true
  dispatchMessage.value = ''
  try {
    const { data } = await donHangApi.autoDieuPhoi()
    dispatchMessage.value = data.message
    if (data.updatedCount > 0) {
      fetchList()
    }
    setTimeout(() => { dispatchMessage.value = '' }, 4000)
  } catch (err) {
    alert(err.response?.data?.message || 'Có lỗi xảy ra khi tự động điều phối')
  } finally {
    isDispatching.value = false
  }
}

onMounted(async () => {
  fetchList()
  const { data } = await danhMucApi.tinhThanh()
  tinhList.value = data.data
})
</script>

<template>
  <div class="animate-fade-in space-y-6">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Đơn hàng</h1>
        <p class="text-sm text-surface-500 dark:text-on-surface-variant mt-1 font-semibold">Quản lý, điều phối và kiểm soát đơn hàng</p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <!-- Toast message -->
        <Transition name="fade">
          <span v-if="dispatchMessage" class="text-xs font-bold text-brand-600 bg-brand-50 border border-brand-200/50 dark:bg-brand-indigo/15 dark:border-brand-indigo/30 dark:text-primary px-4 py-2.5 rounded-xl shadow-glow-sm">
            {{ dispatchMessage }}
          </span>
        </Transition>
        
        <button
          v-if="auth.role === 'ADMIN' || auth.role === 'QUAN_LY'"
          @click="autoDispatch"
          class="btn-secondary text-xs !py-2.5 shadow-sm font-bold gap-1.5"
          :disabled="isDispatching"
        >
          <RefreshCw :size="14" :class="{ 'animate-spin': isDispatching }" />
          Tự động điều phối
        </button>
        <button
          v-if="auth.role === 'KHACH_HANG'"
          @click="router.push('/don-hang/tao')"
          class="btn-primary text-xs !py-2.5 font-bold gap-1.5"
        >
          <Plus :size="15" />
          Tạo đơn hàng mới
        </button>
      </div>
    </div>

    <!-- Filters Section -->
    <div class="card p-5 flex flex-wrap gap-4 items-center">
      <div class="relative flex-1 min-w-[280px]">
        <Search :size="16" class="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 dark:text-on-surface-variant/60" />
        <input
          v-model="filters.keyword"
          @input="onSearch"
          class="input-base !pl-11"
          placeholder="Tìm theo mã vận đơn, tên người nhận, SĐT..."
        />
      </div>
      
      <div class="flex flex-wrap items-center gap-3">
        <select v-model="filters.trang_thai" class="input-base !w-auto pr-8 cursor-pointer font-medium text-surface-700 bg-white/60 dark:bg-surface-container-low/50 dark:text-on-surface">
          <option v-for="o in TRANG_THAI_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        
        <select v-model="filters.ma_tinh" class="input-base !w-auto pr-8 cursor-pointer font-medium text-surface-700 bg-white/60 dark:bg-surface-container-low/50 dark:text-on-surface">
          <option value="">🗺️ Tất cả tỉnh/thành</option>
          <option v-for="t in tinhList" :key="t.ma_tinh" :value="t.ma_tinh">📍 {{ t.ten_tinh }}</option>
        </select>
        
        <button
          @click="fetchList"
          class="btn-secondary !p-3 rounded-xl border border-surface-200 dark:border-outline-variant/20"
          title="Tải lại dữ liệu"
        >
          <RefreshCw :size="15" :class="{ 'animate-spin': state.loading }" />
        </button>
      </div>
    </div>

    <!-- Table Section -->
    <div class="card overflow-hidden">
      <div v-if="state.loading" class="flex items-center justify-center py-24">
        <div class="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>

      <template v-else>
        <div v-if="!state.list.length" class="flex flex-col items-center justify-center py-24 text-surface-400 dark:text-on-surface-variant/40">
          <div class="w-16 h-16 rounded-2xl bg-surface-100 dark:bg-surface-container-high/40 flex items-center justify-center mb-4">
            <Package :size="28" class="text-surface-400 dark:text-on-surface-variant/60 opacity-60" />
          </div>
          <p class="font-bold text-surface-700 dark:text-on-surface">Không tìm thấy đơn hàng</p>
          <p class="text-xs text-surface-400 dark:text-on-surface-variant mt-1">Vui lòng thử lại với từ khóa hoặc bộ lọc khác</p>
        </div>

        <div v-else class="overflow-x-auto">
          <!-- Desktop View -->
          <table class="table-base hidden md:table">
            <thead>
              <tr>
                <th>Mã vận đơn</th>
                <th>Người nhận</th>
                <th>Địa chỉ đích</th>
                <th>Dịch vụ</th>
                <th>Cước phí</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="dh in state.list"
                :key="dh.don_hang_id"
                class="cursor-pointer"
                @click="router.push(`/don-hang/${dh.ma_van_don}`)"
              >
                <!-- Mã vận đơn -->
                <td class="font-medium">
                  <code class="font-mono text-xs px-2.5 py-1.5 bg-brand-50 border border-brand-100 text-brand-700 dark:bg-brand-indigo/10 dark:border-brand-indigo/20 dark:text-primary rounded-lg">
                    {{ dh.ma_van_don }}
                  </code>
                </td>
                
                <!-- Người nhận -->
                <td>
                  <p class="font-bold text-surface-800 dark:text-on-surface text-sm leading-snug">{{ dh.ten_nguoi_nhan }}</p>
                  <p class="text-[11px] text-surface-400 dark:text-on-surface-variant/60 font-medium font-mono mt-0.5">{{ dh.sdt_nguoi_nhan }}</p>
                </td>
                
                <!-- Địa chỉ đích -->
                <td>
                  <div class="flex items-start gap-1">
                    <MapPin :size="13" class="text-surface-400 dark:text-on-surface-variant/50 shrink-0 mt-0.5" />
                    <div class="min-w-0">
                      <p class="text-surface-700 dark:text-on-surface/90 text-xs font-semibold truncate">{{ dh.ten_buu_cuc }}</p>
                      <p class="text-[10px] text-surface-400 dark:text-on-surface-variant/60 font-medium truncate mt-0.5">{{ dh.ten_tinh }}</p>
                    </div>
                  </div>
                </td>
                
                <!-- Dịch vụ -->
                <td>
                  <span
                    class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md uppercase"
                    :class="SERVICE_MAP[dh.ma_dich_vu]?.class || 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'"
                  >
                    {{ SERVICE_MAP[dh.ma_dich_vu]?.label || dh.ma_dich_vu }}
                  </span>
                </td>
                
                <!-- Cước phí -->
                <td class="font-extrabold text-surface-900 dark:text-on-surface text-sm">
                  {{ Number(dh.tong_cuoc_phi || dh.cuoc_phi).toLocaleString('vi-VN') }} ₫
                </td>
                
                <!-- Trạng thái -->
                <td>
                  <StatusBadge :status="dh.trang_thai" />
                </td>
                
                <!-- Ngày tạo -->
                <td>
                  <div class="flex items-center gap-1 text-surface-400 dark:text-on-surface-variant/60 font-mono text-[10px]">
                    <Calendar :size="12" />
                    <span>{{ new Date(dh.thoi_gian_tao).toLocaleDateString('vi-VN') }}</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Mobile View -->
          <div class="md:hidden divide-y divide-surface-100 dark:divide-outline-variant/10 bg-white dark:bg-transparent">
            <div
              v-for="dh in state.list"
              :key="dh.don_hang_id"
              class="p-4 space-y-3 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-container-high/20 transition-colors"
              @click="router.push(`/don-hang/${dh.ma_van_don}`)"
            >
              <div class="flex items-center justify-between">
                <code class="font-mono text-xs px-2 py-0.5 bg-brand-50 border border-brand-100 text-brand-700 dark:bg-brand-indigo/10 dark:border-brand-indigo/20 dark:text-primary rounded-lg">
                  {{ dh.ma_van_don }}
                </code>
                <StatusBadge :status="dh.trang_thai" />
              </div>

              <div class="text-xs space-y-1.5 bg-surface-50 dark:bg-surface-container-high/40 p-2.5 rounded-xl border border-surface-200/50 dark:border-outline-variant/10">
                <div class="flex justify-between">
                  <span class="text-surface-400 dark:text-on-surface-variant/60 font-medium">Người nhận:</span>
                  <span class="font-bold text-surface-800 dark:text-on-surface">{{ dh.ten_nguoi_nhan }} <span class="text-surface-400 dark:text-on-surface-variant/50 font-mono font-medium">({{ dh.sdt_nguoi_nhan }})</span></span>
                </div>
                <div class="flex justify-between items-start">
                  <span class="text-surface-400 dark:text-on-surface-variant/60 font-medium shrink-0">Địa chỉ đích:</span>
                  <span class="font-bold text-surface-700 dark:text-on-surface/90 text-right min-w-0 truncate pl-2">{{ dh.ten_buu_cuc }} · {{ dh.ten_tinh }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-surface-400 dark:text-on-surface-variant/60 font-medium">Dịch vụ:</span>
                  <span
                    class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md uppercase"
                    :class="SERVICE_MAP[dh.ma_dich_vu]?.class || 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'"
                  >
                    {{ SERVICE_MAP[dh.ma_dich_vu]?.label || dh.ma_dich_vu }}
                  </span>
                </div>
                <div class="flex justify-between items-center pt-1.5 border-t border-dashed border-surface-200 dark:border-outline-variant/20">
                  <span class="text-surface-400 dark:text-on-surface-variant/60 font-medium">Cước phí:</span>
                  <span class="font-extrabold text-brand-600 dark:text-indigo-400 font-mono">
                    {{ Number(dh.tong_cuoc_phi || dh.cuoc_phi).toLocaleString('vi-VN') }} ₫
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between text-[10px] text-surface-400 dark:text-on-surface-variant/60 font-mono px-0.5">
                <div class="flex items-center gap-1">
                  <Calendar :size="11" />
                  <span>{{ new Date(dh.thoi_gian_tao).toLocaleDateString('vi-VN') }}</span>
                </div>
                <span class="text-brand-500 dark:text-primary font-bold flex items-center gap-0.5">
                  Chi tiết <ChevronRight :size="10" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <Pagination
          :page="state.page"
          :total-pages="Math.ceil(state.total / state.limit)"
          :total="state.total"
          @change="changePage"
        />
      </template>
    </div>
  </div>
</template>

