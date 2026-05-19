<script setup>
import { ref, computed, watch } from 'vue'
import { donHangApi, danhMucApi } from '@/services/api'
import { AlertCircle, CheckCircle, Search, MapPin } from 'lucide-vue-next'

const trackingNumber = ref('')
const phoneNumber    = ref('')
const loading        = ref(false)
const error          = ref('')
const shipment       = ref(null)
const searched       = ref(false)

// ─── API Key (chỉ dùng để kiểm tra có cấu hình chưa) ────────
const VIETMAP_API_KEY = import.meta.env.VITE_VIETMAP_API_KEY || ''

// ─── GPS ưu tiên: bưu cục quét gần nhất → GPS đơn → null ──
const currentLocationMap = computed(() => {
  if (!shipment.value) return null

  const history = shipment.value.lich_su_quet || []

  // Ưu tiên 1: bưu cục có GPS trong lịch sử quét (duyệt từ cuối)
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i]
    if (h.bc_lat && h.bc_lng) {
      return {
        lat:       parseFloat(h.bc_lat),
        lng:       parseFloat(h.bc_lng),
        address:   h.bc_dia_chi || h.ten_buu_cuc || 'Bưu cục',
        label:     h.ten_buu_cuc || 'Bưu cục',
        timestamp: h.thoi_gian_quet,
      }
    }
  }

  // Ưu tiên 2: GPS từ đơn hàng (địa chỉ nhận)
  if (shipment.value.gps_lat && shipment.value.gps_lng) {
    return {
      lat:       parseFloat(shipment.value.gps_lat),
      lng:       parseFloat(shipment.value.gps_lng),
      address:   shipment.value.dia_chi_nhan || 'Địa chỉ người nhận',
      label:     'Địa chỉ giao hàng',
      timestamp: shipment.value.thoi_gian_tao,
    }
  }

  return null
})

// ─── Bản đồ tĩnh: load qua proxy backend → blob URL ────────
const staticMapUrl = ref(null)
const mapLoading   = ref(false)

watch(currentLocationMap, async (loc) => {
  // Revoke URL cũ để tránh rò rỉ bộ nhớ
  if (staticMapUrl.value) {
    URL.revokeObjectURL(staticMapUrl.value)
    staticMapUrl.value = null
  }
  if (!loc) return

  mapLoading.value = true
  try {
    staticMapUrl.value = await danhMucApi.staticMap({
      lat:     loc.lat,
      lng:     loc.lng,
      address: loc.address,
      zoom:    15,
      size:    '600x400',
    })
  } catch (e) {
    console.warn('Static map error:', e)
  } finally {
    mapLoading.value = false
  }
}, { immediate: true })

// ─── Trạng thái map ──────────────────────────────────────────
const TRANG_THAI_MAP = {
  'CHO_LAY':        { label: 'Chờ lấy',          color: 'bg-slate-100 text-slate-700' },
  'DANG_LAY':       { label: 'Đang lấy',          color: 'bg-blue-100 text-blue-700' },
  'DA_LAY':         { label: 'Đã lấy',            color: 'bg-blue-100 text-blue-700' },
  'TAI_KHO':        { label: 'Tại kho',            color: 'bg-purple-100 text-purple-700' },
  'DANG_VAN_CHUYEN':{ label: 'Đang vận chuyển',   color: 'bg-orange-100 text-orange-700' },
  'TAI_KHO_PHAT':   { label: 'Kho phát',           color: 'bg-purple-100 text-purple-700' },
  'DANG_PHAT':      { label: 'Đang phát',          color: 'bg-orange-100 text-orange-700' },
  'DA_GIAO':        { label: 'Đã giao',            color: 'bg-green-100 text-green-700' },
  'GIAO_THAT_BAI':  { label: 'Thất bại',           color: 'bg-red-100 text-red-700' },
  'HOAN_HANG':      { label: 'Hoàn hàng',          color: 'bg-red-100 text-red-700' },
}

async function handleSearch() {
  error.value    = ''
  shipment.value = null

  if (!trackingNumber.value.trim()) {
    error.value = 'Vui lòng nhập mã vận đơn'
    return
  }

  loading.value = true
  try {
    const { data } = await donHangApi.track({
      ma_van_don:     trackingNumber.value,
      sdt_nguoi_nhan: phoneNumber.value || null,
    })
    shipment.value = data.data
    searched.value = true
  } catch (e) {
    error.value    = e.response?.data?.message || 'Không tìm thấy đơn hàng'
    searched.value = true
  } finally {
    loading.value = false
  }
}

function handleKeyPress(e) {
  if (e.key === 'Enter') handleSearch()
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-surface-50 via-blue-50/30 to-brand-50/20">
    <!-- Background pattern -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none">
      <div class="absolute -top-40 -right-40 w-96 h-96 bg-brand-100/40 rounded-full blur-3xl" />
      <div class="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-100/30 rounded-full blur-3xl" />
    </div>

    <div class="relative">
      <!-- Header -->
      <div class="bg-gradient-to-r from-brand-500 to-brand-700 text-white py-8">
        <div class="max-w-4xl mx-auto px-4">
          <h1 class="text-3xl font-bold mb-2">Tra cứu đơn hàng</h1>
          <p class="text-brand-100">Nhập mã vận đơn để kiểm tra trạng thái giao hàng</p>
        </div>
      </div>

      <!-- Search Card -->
      <div class="max-w-4xl mx-auto px-4 py-8">
        <div class="card p-8">
          <!-- Search Form -->
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-2">Mã vận đơn *</label>
              <input
                v-model="trackingNumber"
                @keypress="handleKeyPress"
                class="input-base"
                placeholder="VD: A1B000000010019201"
                :disabled="loading"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-2">Số điện thoại người nhận</label>
              <input
                v-model="phoneNumber"
                @keypress="handleKeyPress"
                class="input-base"
                placeholder="Nhập số điện thoại (tùy chọn)"
                type="tel"
                :disabled="loading"
              />
            </div>

            <button
              @click="handleSearch"
              :disabled="loading"
              class="btn-primary w-full"
            >
              <Search v-if="!loading" :size="16" />
              <span v-else class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {{ loading ? 'Đang tìm kiếm...' : 'Tra cứu' }}
            </button>
          </div>

          <!-- Error -->
          <Transition name="fade">
            <div v-if="error && searched" class="mt-6 flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle :size="20" class="text-red-600 shrink-0 mt-0.5" />
              <div class="text-sm text-red-600">{{ error }}</div>
            </div>
          </Transition>

          <!-- Result -->
          <Transition name="fade">
            <div v-if="shipment && searched" class="mt-8">
              <!-- Status Summary -->
              <div class="border-t pt-6">
                <div class="flex items-start justify-between mb-8">
                  <div>
                    <h3 class="text-lg font-semibold text-slate-900 mb-1">{{ shipment.ma_van_don }}</h3>
                    <p class="text-sm text-slate-500">{{ new Date(shipment.thoi_gian_tao).toLocaleString('vi-VN') }}</p>
                  </div>
                  <div
                    :class="[
                      'px-4 py-2 rounded-full text-sm font-medium',
                      TRANG_THAI_MAP[shipment.trang_thai]?.color || 'bg-slate-100 text-slate-700'
                    ]"
                  >
                    {{ TRANG_THAI_MAP[shipment.trang_thai]?.label || shipment.trang_thai }}
                  </div>
                </div>
              </div>

              <!-- Map Section -->
              <div v-if="currentLocationMap" class="border-t pt-6">
                <div class="flex items-center gap-2 mb-4">
                  <MapPin :size="20" class="text-brand-600" />
                  <h3 class="text-lg font-semibold text-slate-900">Vị trí hiện tại</h3>
                  <!-- Label badge -->
                  <span class="ml-auto text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full font-medium">
                    📍 {{ currentLocationMap.label }}
                  </span>
                </div>
                <div class="space-y-3">
                  <!-- Map image -->
                  <div class="relative bg-slate-100 rounded-xl overflow-hidden aspect-video border border-slate-200">
                    <!-- Loading skeleton -->
                    <div
                      v-if="mapLoading"
                      class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-200 animate-pulse"
                    >
                      <MapPin :size="28" class="text-slate-400" />
                      <p class="text-xs text-slate-400">Đang tải bản đồ...</p>
                    </div>
                    <!-- Map image -->
                    <img
                      v-else-if="staticMapUrl"
                      :src="staticMapUrl"
                      alt="Vị trí bưu cục"
                      class="w-full h-full object-cover"
                    />
                    <!-- Fallback -->
                    <div v-else class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <MapPin :size="28" />
                      <p class="text-sm">Chưa có dữ liệu bản đồ</p>
                    </div>
                  </div>

                  <!-- Info grid -->
                  <div class="grid grid-cols-2 gap-3">
                    <div class="bg-slate-50 p-3 rounded-lg col-span-2 sm:col-span-1">
                      <p class="text-xs text-slate-500 font-medium mb-1">📍 Địa chỉ</p>
                      <p class="text-sm text-slate-900 font-medium leading-snug">{{ currentLocationMap.address }}</p>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-lg">
                      <p class="text-xs text-slate-500 font-medium mb-1">🕐 Cập nhật lúc</p>
                      <p class="text-sm text-slate-900 font-medium">
                        {{ new Date(currentLocationMap.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Timeline -->
              <div v-if="shipment.lich_su_quet && shipment.lich_su_quet.length > 0" class="border-t pt-6">
                <h3 class="text-lg font-semibold text-slate-900 mb-4">Lịch sử vận chuyển</h3>
                <div class="space-y-4">
                  <div v-for="(event, idx) in shipment.lich_su_quet" :key="idx" class="flex gap-4">
                    <div class="flex flex-col items-center">
                      <div class="w-3 h-3 rounded-full bg-brand-500 mt-1.5" />
                      <div v-if="idx < shipment.lich_su_quet.length - 1" class="w-0.5 h-12 bg-brand-200 my-2" />
                    </div>
                    <div class="pb-4">
                      <p class="text-sm font-medium text-slate-900">{{ event.ten_buu_cuc || 'Hệ thống' }}</p>
                      <p class="text-sm text-slate-600">{{ event.quet_trang_thai }}</p>
                      <p class="text-xs text-slate-400 mt-1">
                        {{ new Date(event.thoi_gian_quet).toLocaleString('vi-VN') }}
                      </p>
                      <p v-if="event.nv_ho_ten" class="text-xs text-slate-500">Người xử lý: {{ event.nv_ho_ten }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>

        <!-- Back to Login -->
        <div class="text-center mt-8">
          <RouterLink to="/login" class="text-sm text-brand-600 hover:text-brand-700 font-medium">
            ← Quay lại đăng nhập
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
