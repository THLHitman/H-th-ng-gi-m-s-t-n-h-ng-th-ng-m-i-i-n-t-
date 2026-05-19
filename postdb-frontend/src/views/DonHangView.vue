<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { donHangApi, danhMucApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import Pagination  from '@/components/shared/Pagination.vue'
import { Search, Plus, Filter, Package, RefreshCw } from 'lucide-vue-next'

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
  { value: 'CHO_LAY',        label: 'Chờ lấy' },
  { value: 'DANG_LAY',       label: 'Đang lấy' },
  { value: 'DA_LAY',         label: 'Đã lấy' },
  { value: 'TAI_KHO',        label: 'Tại kho' },
  { value: 'DANG_VAN_CHUYEN',label: 'Đang vận chuyển' },
  { value: 'TAI_KHO_PHAT',   label: 'Kho phát' },
  { value: 'DANG_PHAT',      label: 'Đang phát' },
  { value: 'DA_GIAO',        label: 'Đã giao' },
  { value: 'GIAO_THAT_BAI',  label: 'Thất bại' },
  { value: 'HOAN_HANG',      label: 'Hoàn hàng' },
]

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

onMounted(async () => {
  fetchList()
  const { data } = await danhMucApi.tinhThanh()
  tinhList.value = data.data
})
</script>

<template>
  <div class="animate-fade-in">
    <div class="page-header">
      <div>
        <h1 class="page-title">Đơn hàng</h1>
        <p class="text-sm text-slate-500 mt-0.5">Quản lý và tra cứu đơn hàng</p>
      </div>
      <button v-if="auth.role === 'KHACH_HANG'" @click="router.push('/don-hang/tao')" class="btn-primary">
        <Plus :size="16" /> Tạo đơn
      </button>
    </div>

    <!-- Filters -->
    <div class="card p-4 mb-4 flex flex-wrap gap-3 items-center">
      <div class="relative flex-1 min-w-[200px]">
        <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input v-model="filters.keyword" @input="onSearch"
          class="input-base !pl-9" placeholder="Tìm theo mã vận đơn, tên, SĐT..." />
      </div>
      <select v-model="filters.trang_thai" class="input-base !w-auto">
        <option v-for="o in TRANG_THAI_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <select v-model="filters.ma_tinh" class="input-base !w-auto">
        <option value="">Tất cả tỉnh/thành</option>
        <option v-for="t in tinhList" :key="t.ma_tinh" :value="t.ma_tinh">{{ t.ten_tinh }}</option>
      </select>
      <button @click="fetchList" class="btn-secondary !px-3">
        <RefreshCw :size="15" :class="{ 'animate-spin': state.loading }" />
      </button>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div v-if="state.loading" class="flex items-center justify-center py-16">
        <div class="w-6 h-6 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
      </div>

      <template v-else>
        <div v-if="!state.list.length" class="flex flex-col items-center justify-center py-16 text-slate-400">
          <Package :size="40" class="mb-3 opacity-30" />
          <p class="text-sm">Không có đơn hàng nào</p>
        </div>

        <table v-else class="table-base">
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
            <tr v-for="dh in state.list" :key="dh.don_hang_id"
              class="cursor-pointer" @click="router.push(`/don-hang/${dh.ma_van_don}`)">
              <td>
                <code class="font-mono text-xs bg-surface-100 px-2 py-0.5 rounded-lg text-brand-700">
                  {{ dh.ma_van_don }}
                </code>
              </td>
              <td>
                <p class="font-medium text-slate-800">{{ dh.ten_nguoi_nhan }}</p>
                <p class="text-xs text-slate-400">{{ dh.sdt_nguoi_nhan }}</p>
              </td>
              <td>
                <p class="text-slate-700">{{ dh.ten_buu_cuc }}</p>
                <p class="text-xs text-slate-400">{{ dh.ten_tinh }}</p>
              </td>
              <td>
                <span class="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded-md text-slate-600">{{ dh.ma_dich_vu }}</span>
              </td>
              <td class="font-medium text-slate-800">
                {{ Number(dh.cuoc_phi).toLocaleString('vi-VN') }}₫
              </td>
              <td><StatusBadge :status="dh.trang_thai" /></td>
              <td class="text-slate-400 text-xs">
                {{ new Date(dh.thoi_gian_tao).toLocaleDateString('vi-VN') }}
              </td>
            </tr>
          </tbody>
        </table>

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
