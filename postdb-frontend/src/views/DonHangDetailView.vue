<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { donHangApi } from '@/services/api'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import PrintDonHangDialog from '@/components/shared/PrintDonHangDialog.vue'
import { ArrowLeft, Package, MapPin, Phone, Clock, CheckCircle, XCircle, Truck, Printer } from 'lucide-vue-next'

const route  = useRoute()
const router = useRouter()
const dh      = ref(null)
const loading = ref(true)
const showPrintDialog = ref(false)

const LOAI_QUET_LABEL = {
  QUET_KHO_NHAP:  { label: 'Nhập kho',      icon: '📥', color: 'bg-blue-50 border-blue-200' },
  QUET_KHO_XUAT:  { label: 'Xuất kho',      icon: '📤', color: 'bg-indigo-50 border-indigo-200' },
  QUET_SHIP_NHAN: { label: 'Shipper nhận',  icon: '🛵', color: 'bg-cyan-50 border-cyan-200' },
  QUET_SHIP_GIAO: { label: 'Giao thành công', icon: '✅', color: 'bg-emerald-50 border-emerald-200' },
  QUET_THAT_BAI:  { label: 'Giao thất bại', icon: '❌', color: 'bg-red-50 border-red-200' },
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
  <div class="animate-fade-in">
    <div class="flex items-center gap-3 mb-6">
      <button @click="router.back()" class="btn-secondary !px-2.5 !py-2">
        <ArrowLeft :size="16" />
      </button>
      <div class="flex-1">
        <h1 class="page-title">Chi tiết đơn hàng</h1>
        <code v-if="dh" class="text-xs font-mono text-brand-600">{{ dh.ma_van_don }}</code>
      </div>
      <button
        v-if="dh"
        @click="showPrintDialog = true"
        class="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition"
      >
        <Printer :size="16" />
        In đơn
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-20">
      <div class="w-6 h-6 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
    </div>

    <template v-else-if="dh">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Left: thông tin đơn -->
        <div class="lg:col-span-2 space-y-4">

          <!-- Mã vận đơn + trạng thái -->
          <div class="card p-5">
            <div class="flex items-start justify-between mb-4">
              <div>
                <p class="text-xs text-slate-400 mb-1">Mã vận đơn</p>
                <code class="font-mono text-lg font-bold text-slate-800 tracking-wider">{{ dh.ma_van_don }}</code>
                <div class="flex items-center gap-3 mt-2 text-xs text-slate-400 font-mono">
                  <span>Rand: <b class="text-slate-600">{{ dh.seg_random }}</b></span>
                  <span>Seq: <b class="text-slate-600">{{ dh.seq_num }}</b></span>
                  <span>Xã: <b class="text-slate-600">{{ dh.ma_xa_dich }}</b></span>
                  <span>Kho: <b class="text-slate-600">{{ dh.ma_kho_dich }}</b></span>
                </div>
              </div>
              <StatusBadge :status="dh.trang_thai" />
            </div>
            <div class="p-3 bg-surface-50 rounded-xl border border-surface-100">
              <p class="text-xs text-slate-400 mb-0.5">Vị trí hiện tại</p>
              <p class="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                <MapPin :size="14" class="text-brand-500" />
                {{ dh.vi_tri_hien_tai || 'Chưa cập nhật' }}
              </p>
            </div>
          </div>

          <!-- Người gửi / nhận -->
          <div class="card p-5 grid grid-cols-2 gap-6">
            <div>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Người gửi</p>
              <p class="font-semibold text-slate-800">{{ dh.gui_ho_ten || '—' }}</p>
              <p class="text-sm text-slate-500">{{ dh.gui_sdt || '—' }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Người nhận</p>
              <p class="font-semibold text-slate-800">{{ dh.ten_nguoi_nhan }}</p>
              <p class="text-sm text-slate-500 flex items-center gap-1"><Phone :size="12" /> {{ dh.sdt_nguoi_nhan }}</p>
              <p class="text-sm text-slate-500 mt-1">{{ dh.dia_chi_nhan }}</p>
              <p class="text-sm text-slate-400">{{ dh.xa_nhan_ten }} — {{ dh.ten_tinh }}</p>
            </div>
          </div>

          <!-- Hàng hóa & cước -->
          <div class="card p-5">
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Hàng hóa & Cước phí</p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p class="text-xs text-slate-400">Loại hàng</p>
                <p class="font-medium text-slate-700 mt-0.5">
                  <span class="mr-1">{{ dh.icon_emoji }}</span>{{ dh.ten_loai }}
                </p>
              </div>
              <div>
                <p class="text-xs text-slate-400">Dịch vụ</p>
                <p class="font-medium text-slate-700 mt-0.5 font-mono text-sm">{{ dh.ma_dich_vu }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-400">Trọng lượng</p>
                <p class="font-medium text-slate-700 mt-0.5">{{ dh.trong_luong_thuc }} kg</p>
              </div>
              <div>
                <p class="text-xs text-slate-400">Cước phí</p>
                <p class="font-semibold text-brand-700 mt-0.5">{{ Number(dh.cuoc_phi).toLocaleString('vi-VN') }}₫</p>
              </div>
              <div v-if="dh.cod_tien_thu > 0">
                <p class="text-xs text-slate-400">COD thu hộ</p>
                <p class="font-semibold text-orange-600 mt-0.5">{{ Number(dh.cod_tien_thu).toLocaleString('vi-VN') }}₫</p>
              </div>
            </div>
            <div v-if="dh.ghi_chu" class="mt-3 p-3 bg-yellow-50 rounded-xl border border-yellow-100 text-sm text-yellow-800">
              📝 {{ dh.ghi_chu }}
            </div>
          </div>
        </div>

        <!-- Right: lịch sử quét -->
        <div class="space-y-4">
          <div class="card p-5">
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Lịch sử vận chuyển</p>

            <div v-if="!dh.lich_su_quet?.length" class="text-center py-6 text-slate-400 text-sm">
              Chưa có lịch sử quét
            </div>

            <div v-else class="space-y-3">
              <div v-for="(ls, idx) in [...dh.lich_su_quet].reverse()" :key="ls.lich_su_id"
                class="relative pl-7">
                <!-- Timeline line -->
                <div v-if="idx < dh.lich_su_quet.length - 1"
                  class="absolute left-2.5 top-5 w-px h-full bg-surface-200" />
                <!-- Dot -->
                <div class="absolute left-0 top-1.5 w-5 h-5 rounded-full flex items-center justify-center text-xs"
                  :class="LOAI_QUET_LABEL[ls.loai_quet]?.color || 'bg-gray-50'">
                  {{ LOAI_QUET_LABEL[ls.loai_quet]?.icon }}
                </div>

                <div class="p-3 rounded-xl border" :class="LOAI_QUET_LABEL[ls.loai_quet]?.color || 'bg-gray-50'">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-semibold text-slate-700">{{ LOAI_QUET_LABEL[ls.loai_quet]?.label }}</span>
                    <span class="text-[10px] text-slate-400 font-mono">
                      {{ new Date(ls.thoi_gian_quet).toLocaleString('vi-VN') }}
                    </span>
                  </div>
                  <p class="text-xs text-slate-600">{{ ls.vi_tri_mo_ta }}</p>
                  <p class="text-[10px] text-slate-400 mt-1">{{ ls.nv_ho_ten }} · {{ ls.ten_vai_tro }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Bưu cục đích -->
          <div class="card p-5">
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Bưu cục đích</p>
            <p class="font-semibold text-slate-800">{{ dh.ten_buu_cuc }}</p>
            <p class="text-sm text-slate-500 mt-0.5 font-mono">{{ dh.ma_buu_cuc }}</p>
            <p class="text-sm text-slate-400 mt-1">{{ dh.ten_xa }} · {{ dh.ten_tinh }}</p>
          </div>
        </div>
      </div>
    </template>

    <!-- Print Dialog -->
    <PrintDonHangDialog
      v-if="showPrintDialog && dh"
      :don-hang="dh"
      @close="showPrintDialog = false"
    />
  </div>
</template>
