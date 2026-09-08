<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { donHangApi } from '@/services/api'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import PrintDonHangDialog from '@/components/shared/PrintDonHangDialog.vue'
import { ArrowLeft, Package, MapPin, Phone, Clock, CheckCircle, XCircle, Truck, Printer, User, Wallet, ClipboardList, Film, Image as ImageIcon } from 'lucide-vue-next'

const route  = useRoute()
const router = useRouter()
const dh      = ref(null)
const loading = ref(true)
const showPrintDialog = ref(false)

const LOAI_QUET_LABEL = {
  QUET_KHO_NHAP:  { label: 'Nhập kho',      icon: '📥', color: 'bg-blue-50 border border-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' },
  QUET_KHO_XUAT:  { label: 'Xuất kho',      icon: '📤', color: 'bg-indigo-50 border border-indigo-100 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20' },
  QUET_SHIP_NHAN: { label: 'Shipper nhận',  icon: '🛵', color: 'bg-cyan-50 border border-cyan-100 text-cyan-800 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/20' },
  QUET_SHIP_GIAO: { label: 'Giao thành công', icon: '✅', color: 'bg-emerald-50 border border-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' },
  QUET_THAT_BAI:  { label: 'Giao thất bại', icon: '❌', color: 'bg-rose-50 border border-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20' },
  DONG_GOI:       { label: 'Đóng gói',     icon: '🎥', color: 'bg-amber-50 border border-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' },
}

const SERVICE_MAP = {
  HOA_TOC:   { label: 'Hỏa tốc',   class: 'bg-red-50 text-red-600 border border-red-200/50 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' },
  NHANH:     { label: 'Nhanh',     class: 'bg-brand-50 text-brand-600 border border-brand-200/50 dark:bg-brand-indigo/10 dark:text-primary dark:border-brand-indigo/20' },
  TIET_KIEM: { label: 'Tiết kiệm', class: 'bg-emerald-50 text-emerald-600 border border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' },
}

onMounted(async () => {
  try {
    const { data } = await donHangApi.detail(route.params.ma)
    dh.value = data.data
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="animate-fade-in space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div class="flex items-center gap-3">
        <button @click="router.back()" class="btn-secondary !p-2.5 rounded-xl border border-surface-200 dark:border-outline-variant/20 shadow-sm" title="Quay lại">
          <ArrowLeft :size="16" />
        </button>
        <div>
          <h1 class="text-2xl font-extrabold text-surface-900 dark:text-on-surface font-display tracking-tight">Chi tiết đơn hàng</h1>
          <div class="flex items-center gap-2 mt-1">
            <code class="font-mono text-xs px-2 py-0.5 bg-brand-50 border border-brand-100 text-brand-700 dark:bg-brand-indigo/10 dark:border-brand-indigo/25 dark:text-primary font-bold rounded">
              {{ route.params.ma }}
            </code>
          </div>
        </div>
      </div>
      
      <button
        v-if="dh"
        @click="showPrintDialog = true"
        class="btn-primary gap-1.5 shadow-sm text-xs font-bold !py-2.5 self-start sm:self-auto"
      >
        <Printer :size="15" />
        In đơn hàng
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-24">
      <div class="w-8 h-8 border-3 border-brand-200 dark:border-outline-variant/15 border-t-brand-600 dark:border-t-brand-indigo rounded-full animate-spin" />
    </div>

    <template v-else-if="dh">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- Left Column: Order details & information -->
        <div class="lg:col-span-2 space-y-6">

          <!-- Bill Header Card -->
          <div class="card p-6 relative overflow-hidden">
            <!-- Background glow -->
            <div class="absolute -right-16 -top-16 w-32 h-32 bg-brand-50 dark:bg-brand-indigo/10 rounded-full blur-2xl" />
            
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
              <div>
                <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-widest mb-1.5">Mã vận đơn</p>
                <code class="font-mono text-2xl font-extrabold text-surface-900 dark:text-on-surface tracking-wider bg-surface-50 dark:bg-surface-container-low/50 px-3 py-1 rounded-xl border border-surface-200 dark:border-outline-variant/15">
                  {{ dh.ma_van_don }}
                </code>
                
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 text-[10px] text-surface-400 dark:text-on-surface-variant/60 font-mono font-medium">
                  <span>Random: <strong class="text-surface-700 dark:text-on-surface/90 font-semibold">{{ dh.seg_random }}</strong></span>
                  <span>Sequence: <strong class="text-surface-700 dark:text-on-surface/90 font-semibold">{{ dh.seq_num }}</strong></span>
                  <span>Mã xã: <strong class="text-surface-700 dark:text-on-surface/90 font-semibold">{{ dh.ma_xa_dich }}</strong></span>
                  <span>Mã kho: <strong class="text-surface-700 dark:text-on-surface/90 font-semibold">{{ dh.ma_kho_dich }}</strong></span>
                </div>
              </div>
              
              <div class="self-start sm:self-auto">
                <StatusBadge :status="dh.trang_thai" />
              </div>
            </div>
            
            <div class="mt-5 p-4 bg-brand-50/40 dark:bg-brand-indigo/10 rounded-2xl border border-brand-100 dark:border-brand-indigo/20 flex items-center gap-3">
              <div class="w-9 h-9 bg-brand-100 dark:bg-brand-indigo/20 flex items-center justify-center rounded-xl text-brand-600 dark:text-brand-indigo shrink-0">
                <MapPin :size="16" />
              </div>
              <div class="min-w-0">
                <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-wider">Vị trí hiện tại</p>
                <p class="text-sm font-bold text-brand-800 dark:text-indigo-400 truncate mt-0.5">
                  {{ dh.vi_tri_hien_tai || 'Chưa cập nhật vị trí' }}
                </p>
              </div>
            </div>
          </div>

          <!-- Sender / Receiver Info -->
          <div class="card p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-surface-200/60 dark:divide-outline-variant/15">
            <!-- Sender -->
            <div class="space-y-3 pb-5 sm:pb-0">
              <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-widest flex items-center gap-1.5">
                <User :size="12" /> Người gửi
              </p>
              <div>
                <p class="font-bold text-surface-900 dark:text-on-surface text-base leading-snug">{{ dh.ten_nguoi_gui || dh.gui_ho_ten || '—' }}</p>
                <p class="text-xs text-surface-400 dark:text-on-surface-variant/60 font-mono font-medium mt-1 flex items-center gap-1.5">
                  <Phone :size="12" class="text-surface-400" />
                  {{ dh.sdt_nguoi_gui || dh.gui_sdt || '—' }}
                </p>
                <p class="text-xs text-surface-600 dark:text-on-surface-variant/80 mt-2 leading-relaxed font-medium bg-surface-50 dark:bg-surface-container-high/40 p-2.5 rounded-lg border border-surface-200/50 dark:border-outline-variant/10">
                  {{ dh.dia_chi_gui || 'Chưa thiết lập địa chỉ gửi' }}
                </p>
              </div>
            </div>
            
            <!-- Receiver -->
            <div class="space-y-3 pt-5 sm:pt-0 sm:pl-6">
              <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-widest flex items-center gap-1.5">
                <User :size="12" /> Người nhận
              </p>
              <div>
                <p class="font-bold text-surface-900 dark:text-on-surface text-base leading-snug">{{ dh.ten_nguoi_nhan }}</p>
                <p class="text-xs text-surface-400 dark:text-on-surface-variant/60 font-mono font-medium mt-1 flex items-center gap-1.5">
                  <Phone :size="12" class="text-surface-400" />
                  {{ dh.sdt_nguoi_nhan }}
                </p>
                <p class="text-xs text-surface-600 dark:text-on-surface-variant/80 mt-2 leading-relaxed font-medium bg-surface-50 dark:bg-surface-container-high/40 p-2.5 rounded-lg border border-surface-200/50 dark:border-outline-variant/10">
                  {{ dh.dia_chi_nhan }}
                </p>
                <p class="text-[10px] text-surface-400 dark:text-on-surface-variant/60 font-bold mt-1.5 pl-2.5 border-l-2 border-brand-400 dark:border-brand-indigo">
                  {{ dh.xa_nhan_ten }} — {{ dh.ten_tinh }}
                </p>
              </div>
            </div>
          </div>

          <!-- Shippers Assigned -->
          <div class="card p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-brand-50/20 dark:bg-surface-container/50 border border-brand-100/50 dark:border-outline-variant/10">
            <!-- Pickup Shipper -->
            <div class="flex gap-3">
              <div class="w-10 h-10 rounded-xl bg-brand-100/50 dark:bg-brand-indigo/15 flex items-center justify-center text-brand-600 dark:text-primary shrink-0 border border-brand-100 dark:border-brand-indigo/25">
                <Truck :size="18" />
              </div>
              <div class="min-w-0">
                <p class="text-[10px] font-bold text-brand-600 dark:text-primary uppercase tracking-widest">Nhân viên lấy hàng</p>
                <p class="font-bold text-surface-800 dark:text-on-surface text-sm mt-1 truncate">{{ dh.nv_lay_ten || 'Chưa điều phối shipper' }}</p>
                <p v-if="dh.nv_lay_sdt" class="text-xs font-semibold text-surface-500 dark:text-on-surface-variant/60 font-mono mt-0.5 flex items-center gap-1">
                  <Phone :size="11" /> {{ dh.nv_lay_sdt }}
                </p>
              </div>
            </div>

            <!-- Delivery Shipper -->
            <div class="flex gap-3">
              <div class="w-10 h-10 rounded-xl bg-indigo-100/50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 border border-indigo-100 dark:border-indigo-500/25">
                <Truck :size="18" />
              </div>
              <div class="min-w-0">
                <p class="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Nhân viên giao hàng</p>
                <p class="font-bold text-surface-800 dark:text-on-surface text-sm mt-1 truncate">{{ dh.nv_giao_ten || 'Chưa điều phối shipper' }}</p>
                <p v-if="dh.nv_giao_sdt" class="text-xs font-semibold text-surface-500 dark:text-on-surface-variant/60 font-mono mt-0.5 flex items-center gap-1">
                  <Phone :size="11" /> {{ dh.nv_giao_sdt }}
                </p>
              </div>
            </div>
          </div>

          <!-- Packaging Evidence Card -->
          <div v-if="dh.hinh_anh_dong_goi || dh.video_dong_goi" class="card p-6 space-y-4">
            <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-widest flex items-center gap-1.5 border-b border-surface-100 dark:border-outline-variant/10 pb-3">
              <Film :size="13" class="text-amber-500" /> Minh chứng đóng gói Camera thực tế
            </p>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Video play -->
              <div v-if="dh.video_dong_goi" class="space-y-1.5">
                <p class="text-xs font-bold text-surface-600 dark:text-on-surface-variant/80 flex items-center gap-1.5">
                  <Film :size="12" /> Video quá trình đóng gói
                </p>
                <div class="aspect-video rounded-2xl overflow-hidden bg-black border border-surface-200 dark:border-outline-variant/10 shadow-inner">
                  <video :src="dh.video_dong_goi" controls preload="metadata" class="w-full h-full object-contain"></video>
                </div>
              </div>

              <!-- Photo view -->
              <div v-if="dh.hinh_anh_dong_goi" class="space-y-1.5">
                <p class="text-xs font-bold text-surface-600 dark:text-on-surface-variant/80 flex items-center gap-1.5">
                  <ImageIcon :size="12" /> Ảnh chụp nhãn vận đơn
                </p>
                <div class="aspect-video rounded-2xl overflow-hidden bg-surface-50 dark:bg-surface-container-high/40 border border-surface-200 dark:border-outline-variant/10 shadow-sm relative group">
                  <img :src="dh.hinh_anh_dong_goi" alt="Nhãn đóng gói" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <a :href="dh.hinh_anh_dong_goi" target="_blank" class="absolute bottom-2 right-2 bg-black/60 hover:bg-black/80 text-white text-[10px] font-bold px-2 py-1 rounded-lg backdrop-blur-sm transition-colors">
                    Xem ảnh gốc
                  </a>
                </div>
              </div>
            </div>

            <div v-if="dh.thoi_gian_dong_goi" class="text-[10px] text-surface-400 dark:text-on-surface-variant/50 font-medium italic pt-2">
              Thời gian đóng gói: {{ new Date(dh.thoi_gian_dong_goi).toLocaleString('vi-VN') }}
            </div>
          </div>

          <!-- Goods & Fee Breakdowns -->
          <div class="card p-6 space-y-5">
            <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/60 uppercase tracking-widest flex items-center gap-1.5 border-b border-surface-100 dark:border-outline-variant/10 pb-3">
              <ClipboardList :size="13" /> Hàng hóa & Phí vận chuyển
            </p>
            
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p class="text-xs font-medium text-surface-400 dark:text-on-surface-variant/60">Loại hàng hóa</p>
                <p class="font-bold text-surface-800 dark:text-on-surface mt-1 flex items-center gap-1.5">
                  <span class="text-base shrink-0">{{ dh.icon_emoji }}</span>
                  <span class="truncate text-sm">{{ dh.ten_loai }}</span>
                </p>
              </div>
              
              <div>
                <p class="text-xs font-medium text-surface-400 dark:text-on-surface-variant/60">Dịch vụ</p>
                <p class="font-bold text-surface-800 mt-1.5">
                  <span
                    class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md uppercase"
                    :class="SERVICE_MAP[dh.ma_dich_vu]?.class || 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'"
                  >
                    {{ SERVICE_MAP[dh.ma_dich_vu]?.label || dh.ma_dich_vu }}
                  </span>
                </p>
              </div>
              
              <div>
                <p class="text-xs font-medium text-surface-400 dark:text-on-surface-variant/60">Trọng lượng</p>
                <p class="font-bold text-surface-800 dark:text-on-surface mt-1 text-sm font-mono">{{ dh.trong_luong_thuc }} kg</p>
              </div>
              
              <div v-if="dh.gia_tri_hang_hoa > 0">
                <p class="text-xs font-medium text-surface-400 dark:text-on-surface-variant/60">Giá trị khai giá</p>
                <p class="font-bold text-surface-800 dark:text-on-surface mt-1 text-sm font-mono">{{ Number(dh.gia_tri_hang_hoa).toLocaleString('vi-VN') }} ₫</p>
              </div>
            </div>

            <!-- Money fields -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-surface-100 dark:border-outline-variant/10 pt-4" v-if="dh.cod_tien_thu > 0">
              <div class="bg-orange-50/50 dark:bg-orange-500/5 p-4 rounded-xl border border-orange-100/60 dark:border-orange-500/20 flex items-center gap-3">
                <div class="w-8 h-8 rounded-lg bg-orange-100/80 dark:bg-orange-500/15 flex items-center justify-center text-orange-600 shrink-0">
                  <Wallet :size="16" />
                </div>
                <div>
                  <p class="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">Tiền thu hộ COD</p>
                  <p class="text-lg font-extrabold text-orange-600 dark:text-orange-400 font-mono mt-0.5">
                    {{ Number(dh.cod_tien_thu).toLocaleString('vi-VN') }} ₫
                  </p>
                </div>
              </div>
            </div>

            <!-- Fee slip detail -->
            <div class="bg-surface-50 dark:bg-surface-container-high/40 border border-surface-200/60 dark:border-outline-variant/15 rounded-2xl p-5 space-y-2.5">
              <p class="text-xs font-bold text-surface-700 dark:text-on-surface border-b border-surface-200/50 dark:border-outline-variant/15 pb-2 flex items-center gap-1.5">
                🎫 Chi tiết cước vận chuyển
              </p>
              
              <div class="flex justify-between text-xs text-surface-600 dark:text-on-surface-variant/80">
                <span>Cước vận chuyển cơ bản:</span>
                <span class="font-semibold text-surface-800 dark:text-on-surface font-mono">{{ Number(dh.cuoc_phi).toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-xs text-surface-600 dark:text-on-surface-variant/80" v-if="dh.phi_thu_ho > 0">
                <span>Phụ phí thu hộ COD:</span>
                <span class="font-semibold text-surface-800 dark:text-on-surface font-mono">{{ Number(dh.phi_thu_ho).toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-xs text-surface-600 dark:text-on-surface-variant/80" v-if="dh.phi_bao_hiem > 0">
                <span>Phụ phí bảo hiểm (0.5%):</span>
                <span class="font-semibold text-surface-800 dark:text-on-surface font-mono">{{ Number(dh.phi_bao_hiem).toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-xs text-surface-600 dark:text-on-surface-variant/80" v-if="dh.phi_vung_sau > 0">
                <span>Phụ phí vùng sâu/vùng xa:</span>
                <span class="font-semibold text-surface-800 dark:text-on-surface font-mono">{{ Number(dh.phi_vung_sau).toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-xs text-surface-600 dark:text-on-surface-variant/80" v-if="dh.phi_giao_ngoai_gio > 0">
                <span>Phụ phí giao ngoài giờ:</span>
                <span class="font-semibold text-surface-800 dark:text-on-surface font-mono">{{ Number(dh.phi_giao_ngoai_gio).toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between items-center text-brand-700 dark:text-primary font-extrabold text-sm border-t border-surface-200/60 dark:border-outline-variant/15 pt-3 mt-1.5">
                <span>TỔNG CƯỚC THANH TOÁN:</span>
                <span class="text-base font-mono bg-brand-50 dark:bg-brand-indigo/15 border border-brand-100 dark:border-brand-indigo/25 px-3 py-1 rounded-xl">
                  {{ Number(dh.tong_cuoc_phi).toLocaleString('vi-VN') }} ₫
                </span>
              </div>
            </div>

            <!-- Notes -->
            <div v-if="dh.ghi_chu" class="p-4 bg-amber-50/50 dark:bg-amber-500/5 rounded-xl border border-amber-100 dark:border-amber-500/20 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <span class="text-sm shrink-0">📝</span>
              <p class="leading-relaxed">{{ dh.ghi_chu }}</p>
            </div>
          </div>

        </div>

        <!-- Right Column: Timeline & destination office info -->
        <div class="space-y-6">
          
          <!-- Timeline Card -->
          <div class="card p-6">
            <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/65 uppercase tracking-widest border-b border-surface-100 dark:border-outline-variant/10 pb-3 mb-4">
              Lịch trình vận chuyển
            </p>

            <div v-if="!dh.lich_su_quet?.length" class="text-center py-10 text-surface-400 dark:text-on-surface-variant/40 text-xs font-medium">
              <Clock :size="24" class="mx-auto opacity-30 mb-2" />
              Chưa ghi nhận lịch trình quét mã
            </div>

            <div v-else class="space-y-4">
              <div
                v-for="(ls, idx) in [...dh.lich_su_quet].reverse()"
                :key="ls.lich_su_id"
                class="relative pl-6"
              >
                <!-- Line -->
                <div
                  v-if="idx < dh.lich_su_quet.length - 1"
                  class="absolute left-[9px] top-5 w-[1px] h-full bg-slate-200 dark:bg-outline-variant/15"
                />
                
                <!-- Bullet dot status -->
                <div
                  class="absolute left-0 top-1.5 w-[20px] h-[20px] rounded-full border bg-white dark:bg-surface-container-high flex items-center justify-center text-[10px] shadow-sm z-10 shrink-0"
                  :class="LOAI_QUET_LABEL[ls.loai_quet]?.color || 'border-slate-300 dark:border-outline-variant/20 text-slate-500'"
                >
                  <span class="shrink-0 -mt-0.5">{{ LOAI_QUET_LABEL[ls.loai_quet]?.icon || '📍' }}</span>
                </div>

                <div class="p-3.5 rounded-xl border bg-white/70 dark:bg-surface-container-high/40 shadow-sm border-surface-200/50 dark:border-outline-variant/15 space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-surface-800 dark:text-on-surface">
                      {{ LOAI_QUET_LABEL[ls.loai_quet]?.label || ls.loai_quet }}
                    </span>
                    <span class="text-[9px] text-surface-400 dark:text-on-surface-variant/50 font-mono font-bold shrink-0">
                      {{ new Date(ls.thoi_gian_quet).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) }} - {{ new Date(ls.thoi_gian_quet).toLocaleDateString('vi-VN') }}
                    </span>
                  </div>
                  
                  <p class="text-[11px] font-semibold text-surface-600 dark:text-on-surface-variant/75 flex items-start gap-1">
                    <MapPin :size="11" class="text-slate-400 dark:text-brand-indigo shrink-0 mt-0.5" />
                    <span>{{ ls.vi_tri_mo_ta }}</span>
                  </p>
                  
                  <div class="text-[9px] text-surface-400 dark:text-on-surface-variant/50 font-bold border-t border-slate-100/50 dark:border-outline-variant/10 pt-1.5 flex items-center gap-1 uppercase tracking-wider">
                    <span>{{ ls.nv_ho_ten }}</span>
                    <span class="text-slate-300 dark:text-outline-variant/10">•</span>
                    <span class="text-brand-500 dark:text-primary">{{ ls.ten_vai_tro }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Destination Office Card -->
          <div class="card p-6 space-y-3 relative overflow-hidden">
            <div class="absolute -right-8 -bottom-8 w-20 h-20 bg-brand-50 dark:bg-brand-indigo/10 rounded-full blur-xl" />
            
            <p class="text-[10px] font-bold text-surface-400 dark:text-on-surface-variant/65 uppercase tracking-widest border-b border-surface-100 dark:border-outline-variant/10 pb-3 mb-2 flex items-center gap-1.5">
              🏢 Bưu cục phát đích
            </p>
            <div class="relative z-10">
              <p class="font-bold text-surface-800 dark:text-on-surface text-sm leading-snug">{{ dh.ten_buu_cuc }}</p>
              <p class="text-xs text-brand-600 dark:text-primary font-bold font-mono mt-1 tracking-wider">{{ dh.ma_buu_cuc }}</p>
              <p class="text-xs text-surface-500 dark:text-on-surface-variant/70 mt-2 font-medium flex items-start gap-1">
                <MapPin :size="13" class="text-surface-400 dark:text-brand-indigo shrink-0 mt-0.5" />
                <span>{{ dh.ten_xa }} · {{ dh.ten_tinh }}</span>
              </p>
            </div>
          </div>
        </div>

      </div>
    </template>

    <!-- Print Dialog Component -->
    <PrintDonHangDialog
      v-if="showPrintDialog && dh"
      :don-hang="dh"
      @close="showPrintDialog = false"
    />
  </div>
</template>

