<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { danhMucApi } from '@/services/api'
import { MapPin, Building2, Tag, Truck, ChevronRight, Plus, MapPinIcon, Info } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter()
const activeTab = ref('tinh')
const tabs = [
  { key: 'tinh',    label: 'Khu vực Tỉnh / TP', icon: MapPin },
  { key: 'buu-cuc', label: 'Bưu cục / Kho hàng', icon: Building2 },
  { key: 'loai',    label: 'Phân loại hàng hóa', icon: Tag },
  { key: 'dich-vu', label: 'Dịch vụ vận chuyển', icon: Truck },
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
  <div class="animate-fade-in space-y-6">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Danh mục hệ thống</h1>
        <p class="text-sm text-surface-500 mt-1 font-semibold">Cấu hình khu vực địa lý, danh sách bưu cục, loại hàng và gói cước dịch vụ</p>
      </div>
      <button v-if="activeTab === 'buu-cuc'" @click="router.push('/danh-muc/them-buu-cuc')" class="btn-primary flex items-center gap-1.5 shadow-md shadow-brand-100">
        <Plus :size="16" />
        <span>Thêm bưu cục</span>
      </button>
    </div>

    <!-- Tabs Selection Pill Bar -->
    <div class="overflow-x-auto w-full md:w-fit scrollbar-none pb-1">
      <div class="flex gap-1.5 p-1.5 bg-surface-200/50 dark:bg-zinc-800/40 backdrop-blur-md rounded-2xl border border-surface-200/30 dark:border-zinc-700/30 w-max md:w-fit flex-nowrap">
        <button v-for="tab in tabs" :key="tab.key"
          @click="activeTab = tab.key"
          class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap shrink-0"
          :class="activeTab === tab.key ? 'bg-white text-brand-600 dark:bg-zinc-800 dark:text-brand-400 shadow-sm' : 'text-surface-500 dark:text-zinc-400 hover:text-surface-700 dark:hover:text-zinc-200'">
          <component :is="tab.icon" :size="14" />
          <span>{{ tab.label }}</span>
        </button>
      </div>
    </div>

    <!-- Loading overlay -->
    <div v-if="loading" class="flex justify-center py-20 card">
      <div class="w-7 h-7 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
    </div>

    <template v-else>
      <!-- Tab: Tỉnh thành list -->
      <div v-if="activeTab === 'tinh'" class="card overflow-hidden border border-surface-200/60 shadow-sm">
        <div class="overflow-x-auto">
          <!-- Desktop View -->
          <table class="table-base hidden md:table">
            <thead>
              <tr>
                <th class="!pl-5 w-16">#</th>
                <th>Mã vùng</th>
                <th>Tên tỉnh / Thành phố</th>
                <th class="pr-5">Cấp hành chính</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(t, i) in data.tinh" :key="t.tinh_id">
                <td class="!pl-5 text-surface-400 font-bold font-mono text-xs">{{ i + 1 }}</td>
                <td>
                  <code class="font-mono font-bold text-brand-600 dark:text-brand-400 bg-brand-50 border border-brand-100/50 px-2.5 py-0.5 rounded-lg text-xs">
                    {{ t.ma_tinh }}
                  </code>
                </td>
                <td class="font-bold text-surface-800 text-xs">{{ t.ten_tinh }}</td>
                <td class="pr-5">
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg border uppercase tracking-wider"
                    :class="t.cap === 'thanh_pho_trung_uong' ? 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25' : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-zinc-700'">
                    {{ t.cap === 'thanh_pho_trung_uong' ? 'Trung ương' : 'Tỉnh lẻ' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Mobile View -->
          <div class="md:hidden divide-y divide-surface-100 bg-white dark:bg-slate-900/40 dark:divide-slate-800">
            <div
              v-for="(t, i) in data.tinh"
              :key="t.tinh_id"
              class="p-4 flex items-center justify-between"
            >
              <div class="flex items-center gap-3">
                <span class="text-surface-400 font-bold font-mono text-xs">{{ i + 1 }}</span>
                <div>
                  <p class="font-bold text-surface-800 dark:text-zinc-200 text-xs">{{ t.ten_tinh }}</p>
                  <p class="text-[9px] text-surface-400 font-bold font-mono mt-0.5">Mã vùng: {{ t.ma_tinh }}</p>
                </div>
              </div>
              
              <span class="text-[9px] font-bold px-2 py-0.5 rounded-lg border uppercase tracking-wider"
                :class="t.cap === 'thanh_pho_trung_uong' ? 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25' : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-zinc-700'">
                {{ t.cap === 'thanh_pho_trung_uong' ? 'Trung ương' : 'Tỉnh lẻ' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab: Bưu cục list -->
      <div v-else-if="activeTab === 'buu-cuc'" class="space-y-4">
        <!-- Filter dropdown -->
        <div class="card p-4 flex items-center gap-3">
          <select v-model="selectedTinh" class="input-base text-xs font-semibold !w-auto">
            <option value="">Tất cả tỉnh / thành phố</option>
            <option v-for="t in data.tinh" :key="t.ma_tinh" :value="t.ma_tinh">{{ t.ten_tinh }}</option>
          </select>
        </div>
        
        <div class="card overflow-hidden border border-surface-200/60 shadow-sm">
          <div class="overflow-x-auto">
            <!-- Desktop View -->
            <table class="table-base hidden md:table">
              <thead>
                <tr>
                  <th class="!pl-5">Mã bưu cục</th>
                  <th>Tên đơn vị bưu cục</th>
                  <th>Phân loại</th>
                  <th>Xã / Phường</th>
                  <th>Khu vực Tỉnh</th>
                  <th class="pr-5">Hotline liên hệ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="bc in data.buuCuc" :key="bc.buu_cuc_id">
                  <td class="!pl-5">
                    <code class="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 border border-brand-100/50 px-2.5 py-0.5 rounded-lg">
                      {{ bc.ma_buu_cuc }}
                    </code>
                    <div class="text-[9px] font-bold font-mono text-surface-400 mt-1">
                      xã:{{ bc.ma_buu_cuc.slice(0,5) }} • bc:{{ bc.ma_buu_cuc.slice(5) }}
                    </div>
                  </td>
                  
                  <td class="font-bold text-surface-800 dark:text-zinc-200 text-xs">{{ bc.ten_buu_cuc }}</td>
                  
                  <td>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-surface-100 text-surface-700 border border-surface-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
                      {{ loaiBuuCucLabel[bc.loai_buu_cuc] || bc.loai_buu_cuc }}
                    </span>
                  </td>
                  
                  <td class="text-xs font-semibold text-surface-600 dark:text-zinc-300">
                    <span class="font-mono text-[10px] font-bold text-surface-400 mr-1 bg-surface-200 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-surface-200/50 dark:border-slate-700">{{ bc.ma_xa }}</span>
                    {{ bc.ten_xa }}
                  </td>
                  
                  <td class="text-xs font-semibold text-surface-500 dark:text-zinc-400">{{ bc.ten_tinh }}</td>
                  
                  <td class="pr-5 text-xs font-bold font-mono text-surface-600 dark:text-zinc-300">{{ bc.so_dien_thoai || '—' }}</td>
                </tr>
              </tbody>
            </table>

            <!-- Mobile View -->
            <div class="md:hidden divide-y divide-surface-100 bg-white dark:bg-slate-900/40 dark:divide-slate-800">
              <div
                v-for="bc in data.buuCuc"
                :key="bc.buu_cuc_id"
                class="p-4 space-y-3"
              >
                <div class="flex items-center justify-between">
                  <code class="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 border border-brand-100/50 px-2.5 py-0.5 rounded-lg">
                    {{ bc.ma_buu_cuc }}
                  </code>
                  <span class="text-[9px] font-bold px-2 py-0.5 rounded-lg bg-surface-100 text-surface-700 border border-surface-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
                    {{ loaiBuuCucLabel[bc.loai_buu_cuc] || bc.loai_buu_cuc }}
                  </span>
                </div>
                
                <div class="text-xs space-y-1.5 bg-surface-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-surface-200/50 dark:border-slate-700/50">
                  <div class="flex justify-between items-start">
                    <span class="text-surface-400 font-medium shrink-0">Tên bưu cục:</span>
                    <span class="font-bold text-surface-800 dark:text-zinc-200 text-right">{{ bc.ten_buu_cuc }}</span>
                  </div>
                  <div class="flex justify-between items-start">
                    <span class="text-surface-400 font-medium shrink-0">Địa chỉ:</span>
                    <span class="font-bold text-surface-700 dark:text-zinc-300 text-right pl-2 min-w-0 truncate">
                      <span class="font-mono text-[9px] font-bold text-surface-400 mr-1 bg-surface-200 dark:bg-slate-800 px-1 py-0.5 rounded border border-surface-200/50 dark:border-slate-700">{{ bc.ma_xa }}</span>
                      {{ bc.ten_xa }} · {{ bc.ten_tinh }}
                    </span>
                  </div>
                  <div class="flex justify-between" v-if="bc.so_dien_thoai">
                    <span class="text-surface-400 font-medium">Hotline:</span>
                    <span class="font-bold font-mono text-surface-700 dark:text-zinc-300">{{ bc.so_dien_thoai }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab: Loại hàng list -->
      <div v-else-if="activeTab === 'loai'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-for="l in data.loai" :key="l.loai_hang_id" class="card p-5 relative overflow-hidden flex flex-col justify-between group">
          <!-- Background accent gradient border -->
          <div class="absolute top-0 left-0 w-1.5 h-full" :style="{ backgroundColor: l.mau || '#6366f1' }" />
          
          <div class="space-y-3.5">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-sm" :style="{ backgroundColor: (l.mau || '#6366f1') + '15', color: l.mau || '#6366f1' }">
                <span>{{ l.icon_emoji || '📦' }}</span>
              </div>
              
              <div>
                <p class="font-extrabold text-xs text-surface-800 dark:text-zinc-100">{{ l.ten_loai }}</p>
                <code class="text-[9px] font-bold font-mono text-surface-400">MÃ: {{ l.ma_loai }}</code>
              </div>
            </div>
            
            <p class="text-[10px] font-semibold text-surface-400 leading-relaxed">Phân khúc hàng gửi chuyên dụng phục vụ tối ưu hành trình đóng gói.</p>
          </div>

          <div class="flex items-center justify-between text-xs pt-4.5 mt-4 border-t border-surface-200/40">
            <span v-if="l.can_bao_quan_dac_biet" class="text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/25 px-2 py-0.5 rounded-lg uppercase tracking-wider">
              Bảo quản đặc biệt
            </span>
            <span v-else class="text-[9px] font-bold bg-slate-50 text-slate-500 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700 px-2 py-0.5 rounded-lg uppercase tracking-wider">
              Hàng tiêu chuẩn
            </span>
            
            <div class="text-right">
              <span class="font-extrabold text-brand-600 dark:text-brand-400 text-xs">+{{ l.phu_thu_phan_tram }}%</span>
              <span class="text-[9px] font-bold text-surface-400 block uppercase tracking-wider">phụ phí</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab: Dịch vụ list -->
      <div v-else-if="activeTab === 'dich-vu'" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div v-for="dv in data.dichVu" :key="dv.dich_vu_id" class="card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div class="space-y-4">
            <div class="flex items-start justify-between">
              <div>
                <code class="font-mono font-bold text-brand-600 dark:text-brand-400 bg-brand-50 border border-brand-100/50 px-2.5 py-0.5 rounded-lg text-xs">
                  {{ dv.ma_dich_vu }}
                </code>
                <h3 class="font-extrabold text-sm text-surface-800 dark:text-zinc-100 mt-2.5">{{ dv.ten_dich_vu }}</h3>
              </div>
              
              <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-lg border uppercase tracking-wider" 
                :class="dv.co_ho_tro_cod ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25' : 'bg-slate-50 text-slate-500 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'">
                {{ dv.co_ho_tro_cod ? 'Có COD' : 'Không hỗ trợ COD' }}
              </span>
            </div>
            
            <p class="text-xs font-semibold text-surface-500 dark:text-zinc-400 leading-relaxed">{{ dv.mo_ta }}</p>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
