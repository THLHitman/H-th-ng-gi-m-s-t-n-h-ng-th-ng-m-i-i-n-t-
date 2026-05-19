<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { danhMucApi } from '@/services/api'
import { MapPin, Building2, Tag, Truck, ChevronRight, Plus } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter()
const activeTab = ref('tinh')
const tabs = [
  { key: 'tinh',    label: 'Tỉnh / Thành phố', icon: MapPin },
  { key: 'buu-cuc', label: 'Bưu cục / Kho',    icon: Building2 },
  { key: 'loai',    label: 'Loại hàng',         icon: Tag },
  { key: 'dich-vu', label: 'Dịch vụ',           icon: Truck },
]

const data = reactive({ tinh: [], xaPhuong: [], buuCuc: [], loai: [], dichVu: [] })
const loading = ref(false)
const selectedTinh = ref('')

async function loadTab(tab) {
  loading.value = true
  try {
    if (tab === 'tinh') {
      const { data: r } = await danhMucApi.tinhThanh()
      data.tinh = r.data
    } else if (tab === 'buu-cuc') {
      const params = {}
      if (selectedTinh.value) params.ma_tinh = selectedTinh.value
      const { data: r } = await danhMucApi.buuCuc(params)
      data.buuCuc = r.data
    } else if (tab === 'loai') {
      const { data: r } = await danhMucApi.loaiHang()
      data.loai = r.data
    } else if (tab === 'dich-vu') {
      const { data: r } = await danhMucApi.dichVu()
      data.dichVu = r.data
    }
  } finally { loading.value = false }
}

watch(activeTab, (t) => loadTab(t))
watch(selectedTinh, () => { if (activeTab.value === 'buu-cuc') loadTab('buu-cuc') })
onMounted(() => loadTab('tinh'))

const loaiBuuCucLabel = { kho: '🏭 Kho TT', phat: '📦 Điểm phát', hub: '🔄 Hub' }
</script>

<template>
  <div class="animate-fade-in">
    <div class="page-header">
      <div>
        <h1 class="page-title">Danh mục</h1>
        <p class="text-sm text-slate-500 mt-0.5">Quản lý dữ liệu danh mục hệ thống</p>
      </div>
      <button v-if="activeTab === 'buu-cuc'" @click="router.push('/danh-muc/them-buu-cuc')" class="btn-primary">
        <Plus :size="16" /> Thêm bưu cục
      </button>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 bg-surface-100 p-1 rounded-xl mb-4 w-fit">
      <button v-for="tab in tabs" :key="tab.key"
        @click="activeTab = tab.key"
        class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
        :class="activeTab === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'">
        <component :is="tab.icon" :size="15" />
        {{ tab.label }}
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <div class="w-6 h-6 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
    </div>

    <!-- Tab: Tỉnh thành -->
    <div v-else-if="activeTab === 'tinh'" class="card overflow-hidden">
      <table class="table-base">
        <thead><tr><th>#</th><th>Mã tỉnh</th><th>Tên tỉnh / Thành phố</th><th>Cấp</th></tr></thead>
        <tbody>
          <tr v-for="(t, i) in data.tinh" :key="t.tinh_id">
            <td class="text-slate-400 font-mono text-xs">{{ i + 1 }}</td>
            <td><code class="font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">{{ t.ma_tinh }}</code></td>
            <td class="font-medium text-slate-800">{{ t.ten_tinh }}</td>
            <td>
              <span class="text-xs px-2 py-0.5 rounded-md"
                :class="t.cap === 'thanh_pho_trung_uong' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'">
                {{ t.cap === 'thanh_pho_trung_uong' ? 'Thành phố TW' : 'Tỉnh' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tab: Bưu cục -->
    <div v-else-if="activeTab === 'buu-cuc'">
      <div class="card p-4 mb-4 flex gap-3">
        <select v-model="selectedTinh" class="input-base !w-auto">
          <option value="">Tất cả tỉnh/thành</option>
          <option v-for="t in data.tinh" :key="t.ma_tinh" :value="t.ma_tinh">{{ t.ten_tinh }}</option>
        </select>
      </div>
      <div class="card overflow-hidden">
        <table class="table-base">
          <thead><tr><th>Mã bưu cục</th><th>Tên bưu cục</th><th>Loại</th><th>Xã/Phường</th><th>Tỉnh</th><th>SĐT</th></tr></thead>
          <tbody>
            <tr v-for="bc in data.buuCuc" :key="bc.buu_cuc_id">
              <td>
                <code class="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">{{ bc.ma_buu_cuc }}</code>
                <div class="text-[10px] font-mono text-slate-400 mt-0.5">
                  xa:{{ bc.ma_buu_cuc.slice(0,5) }} kho:{{ bc.ma_buu_cuc.slice(5) }}
                </div>
              </td>
              <td class="font-medium text-slate-800">{{ bc.ten_buu_cuc }}</td>
              <td><span class="text-xs">{{ loaiBuuCucLabel[bc.loai_buu_cuc] }}</span></td>
              <td class="text-sm text-slate-600">
                <span class="font-mono text-xs text-slate-400">{{ bc.ma_xa }}</span> {{ bc.ten_xa }}
              </td>
              <td class="text-sm text-slate-500">{{ bc.ten_tinh }}</td>
              <td class="text-sm text-slate-400 font-mono">{{ bc.so_dien_thoai || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab: Loại hàng -->
    <div v-else-if="activeTab === 'loai'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <div v-for="l in data.loai" :key="l.loai_hang_id" class="card p-4">
        <div class="flex items-center gap-3 mb-3">
          <span class="text-2xl">{{ l.icon_emoji }}</span>
          <div>
            <p class="font-semibold text-slate-800">{{ l.ten_loai }}</p>
            <code class="text-xs font-mono text-slate-400">{{ l.ma_loai }}</code>
          </div>
        </div>
        <div class="flex items-center justify-between text-sm">
          <span v-if="l.can_bao_quan_dac_biet" class="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-md">Bảo quản đặc biệt</span>
          <span v-else class="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md">Thông thường</span>
          <span class="font-medium text-brand-700">+{{ l.phu_thu_phan_tram }}%</span>
        </div>
      </div>
    </div>

    <!-- Tab: Dịch vụ -->
    <div v-else-if="activeTab === 'dich-vu'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div v-for="dv in data.dichVu" :key="dv.dich_vu_id" class="card p-5">
        <div class="flex items-start justify-between mb-2">
          <div>
            <code class="text-xs font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">{{ dv.ma_dich_vu }}</code>
            <p class="font-semibold text-slate-800 mt-1.5">{{ dv.ten_dich_vu }}</p>
          </div>
          <span class="text-xs px-2 py-0.5 rounded-md" :class="dv.co_ho_tro_cod ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'">
            {{ dv.co_ho_tro_cod ? '✓ COD' : '✗ COD' }}
          </span>
        </div>
        <p class="text-sm text-slate-500">{{ dv.mo_ta }}</p>
        <p class="text-xs text-slate-400 mt-2">⏱ Dự kiến: {{ dv.thoi_gian_du_kien_h }}h</p>
      </div>
    </div>
  </div>
</template>
