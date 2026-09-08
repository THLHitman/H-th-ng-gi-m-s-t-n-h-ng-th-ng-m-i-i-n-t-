<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { donHangApi, danhMucApi } from '@/services/api'
import { AlertCircle, CheckCircle, Search, MapPin, Package, Calendar, Phone, ArrowLeft } from 'lucide-vue-next'

const trackingNumber = ref('')
const phoneNumber    = ref('')
const loading        = ref(false)
const error          = ref('')
const shipment       = ref(null)
const searched       = ref(false)

const VIETMAP_API_KEY = import.meta.env.VITE_VIETMAP_API_KEY || ''

const currentLocationMap = computed(() => {
  if (!shipment.value) return null

  const history = shipment.value.lich_su_quet || []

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

  return null
})

const timelineEvents = computed(() => {
  if (!shipment.value) return []
  
  const events = []
  
  events.push({
    ten_buu_cuc: 'Hệ thống',
    quet_trang_thai: 'Đơn hàng được tạo thành công',
    thoi_gian_quet: shipment.value.thoi_gian_tao,
    nv_ho_ten: null,
    isCreated: true
  })
  
  if (shipment.value.lich_su_quet && shipment.value.lich_su_quet.length > 0) {
    events.push(...shipment.value.lich_su_quet)
  }
  
  return events.reverse()
})

const mapLoading   = ref(false)
let mapInstance = null
let markerInstance = null

watch(currentLocationMap, async (loc) => {
  if (!loc) {
    if (mapInstance) {
      mapInstance.remove()
      mapInstance = null
      markerInstance = null
    }
    return
  }

  mapLoading.value = true
  
  // Chờ cho phần tử DOM được Vue render xong
  await nextTick()

  const mapEl = document.getElementById('tracking-map')
  if (!mapEl) {
    mapLoading.value = false
    return
  }

  // Đợi thư viện Vietmap GL tải xong từ CDN
  let retries = 0
  while (!window.vietmapgl && retries < 30) {
    await new Promise(resolve => setTimeout(resolve, 100))
    retries++
  }

  if (!window.vietmapgl) {
    console.error('Không thể tải thư viện Vietmap GL từ CDN')
    mapLoading.value = false
    return
  }

  // Lấy API Key động của Vietmap từ backend
  let key = VIETMAP_API_KEY
  if (!key) {
    try {
      const { data } = await danhMucApi.vietmapKey()
      key = data.apiKey
    } catch (e) {
      console.warn('Không thể tải key Vietmap từ backend:', e)
    }
  }

  if (!key) {
    mapLoading.value = false
    return
  }

  const latLng = [loc.lng, loc.lat] // Vietmap GL dùng định dạng [lng, lat]

  if (!mapInstance) {
    try {
      mapInstance = new window.vietmapgl.Map({
        container: 'tracking-map',
        style: `https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=${key}`,
        center: latLng,
        zoom: 15,
        transformRequest: (url, resourceType) => {
          if (url.includes('vietmap.vn')) {
            let newUrl = url;
            if (url.includes('apikey=')) {
              newUrl = url.replace(/apikey=[a-zA-Z0-9]+/g, `apikey=${key}`);
            } else {
              const separator = url.includes('?') ? '&' : '?';
              newUrl = `${url}${separator}apikey=${key}`;
            }
            console.log('[MAP_URL_TRANSFORM] Replaced:', url, '->', newUrl);
            return { url: newUrl };
          }
          return { url };
        }
      })

      mapInstance.addControl(new window.vietmapgl.NavigationControl(), 'top-right')

      // Khi bản đồ load xong, tắt trạng thái loading và tự động resize để tránh lỗi hiển thị lệch
      mapInstance.on('load', () => {
        mapLoading.value = false
        mapInstance.resize()
      })

      mapInstance.on('error', (err) => {
        console.warn('Lỗi tải bản đồ (không nghiêm trọng):', err?.error?.message || err?.message || err)
        // Vẫn tắt loading để xem được những gì hiển thị được
        mapLoading.value = false
      })

      // Fallback tắt loading sau tối đa 2.5 giây đề phòng sự cố kết nối
      setTimeout(() => {
        if (mapLoading.value) {
          mapLoading.value = false
          if (mapInstance) mapInstance.resize()
        }
      }, 2500)

      markerInstance = new window.vietmapgl.Marker()
        .setLngLat(latLng)
        .setPopup(new window.vietmapgl.Popup({ offset: 25 })
          .setHTML(`<div style="font-family: 'Sora', sans-serif; padding: 4px;"><b style="color: #4f46e5; font-size: 12px;">${loc.label}</b><br><span style="font-size: 11px; color: #4b5563;">${loc.address}</span></div>`))
        .addTo(mapInstance)

      markerInstance.togglePopup()
    } catch (err) {
      console.error('Lỗi khởi tạo bản đồ Vietmap GL:', err)
      mapLoading.value = false
    }
  } else {
    try {
      mapInstance.setCenter(latLng)
      markerInstance.setLngLat(latLng)
        .setPopup(new window.vietmapgl.Popup({ offset: 25 })
          .setHTML(`<div style="font-family: 'Sora', sans-serif; padding: 4px;"><b style="color: #4f46e5; font-size: 12px;">${loc.label}</b><br><span style="font-size: 11px; color: #4b5563;">${loc.address}</span></div>`))
      
      // Mở popup và tự resize lại bản đồ
      markerInstance.togglePopup()
      mapInstance.resize()
      mapLoading.value = false
    } catch (err) {
      console.error('Lỗi cập nhật bản đồ Vietmap GL:', err)
      mapLoading.value = false
    }
  }
}, { immediate: true })

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
    markerInstance = null
  }
})

const TRANG_THAI_MAP = {
  'CHO_LAY':        { label: 'Chờ lấy',          color: 'bg-slate-50 text-slate-600 border border-slate-200/50' },
  'DANG_LAY':       { label: 'Đang lấy',          color: 'bg-sky-50 text-sky-600 border border-sky-200/50' },
  'DA_LAY':         { label: 'Đã lấy',            color: 'bg-indigo-50 text-indigo-600 border border-indigo-200/50' },
  'TAI_KHO':        { label: 'Tại kho',            color: 'bg-violet-50 text-violet-600 border border-violet-200/50' },
  'DANG_VAN_CHUYEN':{ label: 'Đang vận chuyển',   color: 'bg-amber-50 text-amber-600 border border-amber-200/50 animate-pulse' },
  'TAI_KHO_PHAT':   { label: 'Kho phát',           color: 'bg-orange-50 text-orange-600 border border-orange-200/50' },
  'DANG_PHAT':      { label: 'Đang phát',          color: 'bg-cyan-50 text-cyan-600 border border-cyan-200/50 animate-pulse' },
  'DA_GIAO':        { label: 'Đã giao',            color: 'bg-emerald-50 text-emerald-600 border border-emerald-200/50' },
  'GIAO_THAT_BAI':  { label: 'Thất bại',           color: 'bg-rose-50 text-rose-600 border border-rose-200/50' },
  'HOAN_HANG':      { label: 'Hoàn hàng',          color: 'bg-purple-50 text-purple-600 border border-purple-200/50' },
}

async function handleSearch() {
  error.value    = ''
  shipment.value = null

  if (!trackingNumber.value.trim()) {
    error.value = 'Vui lòng nhập mã vận đơn để tiếp tục'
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
    error.value    = e.response?.data?.message || 'Mã vận đơn không tồn tại hoặc sai số điện thoại'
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
  <div class="min-h-screen bg-gradient-to-br from-surface-50 via-brand-50/20 to-indigo-50/30 p-4 sm:p-6 relative overflow-hidden flex flex-col items-center">
    
    <!-- Glowing blobs -->
    <div class="absolute -top-48 -right-48 w-96 h-96 bg-brand-200/40 rounded-full blur-3xl" />
    <div class="absolute -bottom-48 -left-48 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl" />

    <div class="relative w-full max-w-4xl space-y-6 z-10 my-auto">
      <!-- Title & Branding -->
      <div class="text-center space-y-3">
        <div class="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 items-center justify-center shadow-lg shadow-brand-200">
          <Package :size="28" class="text-white" />
        </div>
        <h1 class="text-3xl sm:text-4xl font-extrabold font-display text-surface-900 dark:text-zinc-100 tracking-tight">Tra cứu hành trình</h1>
        <p class="text-surface-500 text-sm font-semibold">Theo dõi bưu gửi, cập nhật trạng thái đơn hàng thời gian thực</p>
      </div>

      <!-- Main Search Card -->
      <div class="card p-6 sm:p-8 bg-white/70 backdrop-blur-lg">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Mã vận đơn -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-surface-500 mb-1.5">Mã vận đơn *</label>
            <div class="relative">
              <Package :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                v-model="trackingNumber"
                @keypress="handleKeyPress"
                class="input-base !pl-11"
                placeholder="VD: PDB123456789"
                :disabled="loading"
              />
            </div>
          </div>

          <!-- SĐT Người nhận -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-surface-500 mb-1.5">Số điện thoại nhận (tùy chọn)</label>
            <div class="relative">
              <Phone :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                v-model="phoneNumber"
                @keypress="handleKeyPress"
                class="input-base !pl-11"
                placeholder="Nhập SĐT để bảo mật"
                type="tel"
                :disabled="loading"
              />
            </div>
          </div>
        </div>

        <button
          @click="handleSearch"
          :disabled="loading"
          class="btn-primary w-full mt-5 !py-3.5 flex items-center justify-center gap-2 font-bold"
        >
          <Search v-if="!loading" :size="16" />
          <span v-else class="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ loading ? 'Đang kiểm tra thông tin...' : 'Tra cứu hành trình' }}
        </button>

        <!-- Error panel -->
        <Transition name="fade">
          <div v-if="error && searched" class="mt-6 flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-medium">
            <AlertCircle :size="18" class="shrink-0 mt-0.5" />
            <p>{{ error }}</p>
          </div>
        </Transition>

        <!-- Shipment Lookup Results -->
        <Transition name="fade">
          <div v-if="shipment && searched" class="mt-8 space-y-6 border-t border-surface-200/60 pt-6">
            
            <!-- Result Summary Header -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p class="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Mã vận đơn</p>
                <h3 class="text-xl font-mono font-extrabold text-surface-900 dark:text-zinc-100 mt-0.5">{{ shipment.ma_van_don }}</h3>
                <p class="text-[11px] text-surface-400 font-semibold font-mono mt-1 flex items-center gap-1">
                  <Calendar :size="11" /> Ngày tạo: {{ new Date(shipment.thoi_gian_tao).toLocaleString('vi-VN') }}
                </p>
              </div>
              <div class="self-start sm:self-auto">
                <span class="inline-block text-xs font-bold px-3 py-1.5 rounded-xl uppercase shadow-sm" :class="TRANG_THAI_MAP[shipment.trang_thai]?.color">
                  {{ TRANG_THAI_MAP[shipment.trang_thai]?.label || shipment.trang_thai }}
                </span>
              </div>
            </div>


            <!-- Map View Area -->
            <div v-if="currentLocationMap" class="space-y-3">
              <div class="flex items-center gap-2 border-b border-surface-100 pb-2">
                <MapPin :size="16" class="text-brand-600 dark:text-indigo-400" />
                <h4 class="text-sm font-bold text-surface-800 font-display">Vị trí hiện tại của đơn hàng</h4>
                <span class="ml-auto text-[10px] font-bold text-brand-600 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-lg">
                  {{ currentLocationMap.label }}
                </span>
              </div>
              
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <!-- Map frame -->
                <div class="md:col-span-2 relative bg-surface-100 rounded-2xl overflow-hidden aspect-video border border-surface-200 shadow-inner">
                  <div
                    v-if="mapLoading"
                    class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-200 animate-pulse z-10 pointer-events-none"
                  >
                    <MapPin :size="24" class="text-slate-400 animate-bounce" />
                    <p class="text-xs font-semibold text-slate-400">Đang tải bản đồ bưu cục...</p>
                  </div>
                  
                  <div id="tracking-map" class="w-full h-full"></div>
                </div>

                <!-- Map Info fields -->
                <div class="flex flex-col justify-between gap-3">
                  <div class="bg-surface-50 p-4 rounded-xl border border-surface-200/50 space-y-1">
                    <p class="text-[10px] font-bold text-surface-400 uppercase tracking-wider">📍 Bưu cục cập nhật</p>
                    <p class="text-xs font-bold text-surface-800 leading-relaxed">{{ currentLocationMap.address }}</p>
                  </div>
                  <div class="bg-surface-50 p-4 rounded-xl border border-surface-200/50 space-y-1">
                    <p class="text-[10px] font-bold text-surface-400 uppercase tracking-wider">🕐 Thời gian cập nhật</p>
                    <p class="text-xs font-bold text-surface-800">
                      {{ new Date(currentLocationMap.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) }} - {{ new Date(currentLocationMap.timestamp).toLocaleDateString('vi-VN') }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Route Timeline History -->
            <div v-if="timelineEvents.length > 0" class="space-y-4">
              <h4 class="text-sm font-bold text-surface-800 font-display border-b border-surface-100 pb-2">Hành trình chi tiết</h4>
              
              <div class="space-y-0">
                <div v-for="(event, idx) in timelineEvents" :key="'event-'+idx" class="flex gap-4 relative">
                  <div class="flex flex-col items-center shrink-0">
                    <div :class="[
                      'w-3.5 h-3.5 rounded-full border-2 border-white z-10 relative mt-1.5 shadow-sm',
                      idx === 0 ? 'bg-brand-500 ring-4 ring-brand-100 animate-pulse' : 'bg-slate-300'
                    ]" />
                    <div v-if="idx < timelineEvents.length - 1" class="absolute top-4 bottom-0 w-0.5 bg-slate-200" style="left: 0.38rem;" />
                  </div>
                  
                  <div class="pb-6 w-full space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <p :class="['text-xs font-bold', idx === 0 ? 'text-brand-800 dark:text-zinc-200' : 'text-surface-800']">
                        {{ event.ten_buu_cuc || 'Hệ thống tự động' }}
                      </p>
                      <p class="text-[10px] text-surface-400 font-mono font-semibold">
                        {{ new Date(event.thoi_gian_quet).toLocaleString('vi-VN') }}
                      </p>
                    </div>
                    
                    <p :class="['text-xs font-semibold leading-relaxed', idx === 0 ? 'text-brand-700' : 'text-surface-500 dark:text-zinc-400']">
                      {{ event.quet_trang_thai || event.trang_thai }}
                    </p>
                    
                    <p v-if="event.nv_ho_ten" class="text-[10px] text-surface-400 font-bold uppercase tracking-wider">
                      Nhân viên xử lý: {{ event.nv_ho_ten }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </Transition>
      </div>

      <!-- Router Link back to Login page -->
      <div class="text-center">
        <RouterLink to="/login" class="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase tracking-wider bg-white/50 border border-surface-200 px-4 py-2.5 rounded-xl shadow-sm hover:bg-white/80">
          <ArrowLeft :size="13" /> Quay lại trang đăng nhập
        </RouterLink>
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

