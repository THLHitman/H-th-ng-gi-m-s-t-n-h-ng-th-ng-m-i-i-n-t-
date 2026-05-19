<script setup>
import { ref, reactive } from 'vue'
import { quetMaApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import BarcodeScanner from '@/components/shared/BarcodeScanner.vue'
import { ScanLine, CheckCircle2, XCircle, Send, Camera } from 'lucide-vue-next'

const auth = useAuthStore()

const form = reactive({
  ma_van_don: '',
  loai_quet:  '',
  ghi_chu:    '',
})
const loading      = ref(false)
const result       = ref(null)   // { success, message, data }
const showScanner  = ref(false)  // modal camera

// Callback khi scanner đọc được mã
function onScanned(code) {
  form.ma_van_don = code.trim()
  // Nếu đã chọn loại quét thì submit luôn
  if (form.loai_quet) {
    handleScan()
  }
}

// Loại quét theo vai trò
const LOAI_QUET_OPTIONS = {
  ADMIN: [
    { value: 'QUET_KHO_NHAP',  label: '📥 Nhập kho' },
    { value: 'QUET_KHO_XUAT',  label: '📤 Xuất kho' },
    { value: 'QUET_SHIP_NHAN', label: '🛵 Shipper nhận' },
    { value: 'QUET_SHIP_GIAO', label: '✅ Giao thành công' },
    { value: 'QUET_THAT_BAI',  label: '❌ Giao thất bại' },
  ],
  KHO: [
    { value: 'QUET_KHO_NHAP', label: '📥 Nhập kho' },
    { value: 'QUET_KHO_XUAT', label: '📤 Xuất kho' },
  ],
  SHIPPER: [
    { value: 'QUET_SHIP_NHAN', label: '🛵 Shipper nhận' },
    { value: 'QUET_SHIP_GIAO', label: '✅ Giao thành công' },
    { value: 'QUET_THAT_BAI',  label: '❌ Giao thất bại' },
  ],
}
const options = LOAI_QUET_OPTIONS[auth.role] || LOAI_QUET_OPTIONS.ADMIN

async function handleScan() {
  if (!form.ma_van_don || !form.loai_quet) {
    result.value = { success: false, message: 'Vui lòng nhập mã vận đơn và chọn loại quét' }
    return
  }
  loading.value = true
  result.value  = null
  try {
    const res = await quetMaApi.quet({ ...form })
    // res.data = { success, message, data: { ma_van_don, trang_thai_cu, trang_thai_moi, vi_tri_hien_tai } }
    result.value = { success: true, message: res.data.message, data: res.data.data }
    form.ma_van_don = ''
    form.ghi_chu    = ''
  } catch (e) {
    console.error('Quét mã error:', e)
    result.value = { success: false, message: e.response?.data?.message || e.message || 'Quét thất bại' }
  } finally {
    loading.value = false
  }
}

// Auto focus input sau khi quét
function focusInput() {
  document.querySelector('#ma-input')?.focus()
}

function openScanner() {
  if (!form.loai_quet) {
    result.value = { success: false, message: 'Vui lòng chọn loại quét trước khi mở camera' }
    return
  }
  showScanner.value = true
}
</script>

<template>
  <div class="animate-fade-in max-w-xl mx-auto">
    <div class="page-header">
      <div>
        <h1 class="page-title">Quét mã vận đơn</h1>
        <p class="text-sm text-slate-500 mt-0.5">Cập nhật trạng thái đơn hàng</p>
      </div>
    </div>

    <!-- Form quét -->
    <div class="card p-6 space-y-4">

      <!-- Mã vận đơn -->
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1.5">
          Mã vận đơn <span class="text-red-500">*</span>
        </label>
        <div class="flex gap-2">
          <div class="relative flex-1">
            <ScanLine :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="ma-input"
              v-model="form.ma_van_don"
              @keyup.enter="handleScan"
              class="input-base !pl-9 font-mono text-sm tracking-wider"
              placeholder="Nhập hoặc quét mã 19 ký tự..."
              maxlength="19"
              autocomplete="off"
            />
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-300 font-mono">
              {{ form.ma_van_don.length }}/19
            </span>
          </div>
          <button
            @click="openScanner"
            class="btn-secondary !px-4 h-11 gap-1.5"
            title="Mở camera quét mã"
          >
            <Camera :size="18" />
          </button>
        </div>
      </div>

      <!-- Loại quét -->
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1.5">
          Loại quét <span class="text-red-500">*</span>
        </label>
        <div class="grid grid-cols-1 gap-2">
          <label v-for="opt in options" :key="opt.value"
            class="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all"
            :class="form.loai_quet === opt.value
              ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-300'
              : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50'">
            <input type="radio" v-model="form.loai_quet" :value="opt.value" class="sr-only" />
            <span class="text-lg">{{ opt.label.split(' ')[0] }}</span>
            <span class="text-sm font-medium text-slate-700">{{ opt.label.substring(opt.label.indexOf(' ') + 1) }}</span>
            <span v-if="form.loai_quet === opt.value" class="ml-auto">
              <CheckCircle2 :size="16" class="text-brand-600" />
            </span>
          </label>
        </div>
      </div>

      <!-- Ghi chú -->
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1.5">Ghi chú (tuỳ chọn)</label>
        <input v-model="form.ghi_chu" class="input-base" placeholder="Lý do thất bại, ghi chú giao hàng..." />
      </div>

      <!-- Submit -->
      <button
        @click="handleScan"
        :disabled="loading || !form.ma_van_don || !form.loai_quet"
        class="btn-primary w-full">
        <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        <Send v-else :size="16" />
        {{ loading ? 'Đang xử lý...' : 'Xác nhận quét' }}
      </button>
    </div>

    <!-- Barcode Scanner Modal -->
    <BarcodeScanner
      v-model="showScanner"
      @scanned="onScanned"
    />

    <!-- Kết quả -->
    <Transition name="slide-up">
      <div v-if="result" class="mt-4">
        <div class="card p-5" :class="result.success ? 'border-emerald-200 bg-emerald-50/50' : 'border-red-200 bg-red-50/50'">
          <div class="flex items-center gap-3 mb-3">
            <CheckCircle2 v-if="result.success" :size="22" class="text-emerald-500 shrink-0" />
            <XCircle      v-else                :size="22" class="text-red-500 shrink-0" />
            <p class="font-semibold" :class="result.success ? 'text-emerald-800' : 'text-red-700'">
              {{ result.message }}
            </p>
          </div>
          <template v-if="result.success && result.data">
            <div class="grid grid-cols-2 gap-3 text-sm mt-3">
              <div>
                <p class="text-xs text-slate-400">Trạng thái cũ</p>
                <StatusBadge :status="result.data.trang_thai_cu" class="mt-1" />
              </div>
              <div>
                <p class="text-xs text-slate-400">Trạng thái mới</p>
                <StatusBadge :status="result.data.trang_thai_moi" class="mt-1" />
              </div>
              <div class="col-span-2">
                <p class="text-xs text-slate-400">Vị trí cập nhật</p>
                <p class="text-sm font-medium text-slate-700 mt-0.5">{{ result.data.vi_tri_hien_tai }}</p>
              </div>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </div>
</template>
