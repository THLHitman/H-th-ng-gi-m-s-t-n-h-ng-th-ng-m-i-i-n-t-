<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { danhMucApi } from '@/services/api'
import { ArrowLeft, Check, AlertCircle, MapPin, Loader, Search, X, Landmark, Compass, Phone } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter()

const loading = ref(false)
const submitting = ref(false)
const geocoding = ref(false)
const message = ref({ type: '', text: '' })
const tinhThanh = ref([])
const xaPhuong = ref([])
const selectedTinh = ref('')
const searchTinh = ref('')
const searchXa = ref('')
const showTinhDropdown = ref(false)
const showXaDropdown = ref(false)
const showDiaChiDropdown = ref(false)
const searchingDiaChi = ref(false)
const diaChiSuggestions = ref([])

let diaChiDebounceTimer = null
let diaChiRequestSeq = 0

const filteredTinh = computed(() => {
  if (!searchTinh.value.trim()) return tinhThanh.value
  const query = searchTinh.value.toLowerCase()
  return tinhThanh.value.filter(t => 
    t.ten_tinh.toLowerCase().includes(query) || 
    t.ma_tinh.includes(query)
  )
})

const filteredXa = computed(() => {
  if (!searchXa.value.trim()) return xaPhuong.value
  const query = searchXa.value.toLowerCase()
  return xaPhuong.value.filter(x => 
    x.ten_xa.toLowerCase().includes(query) || 
    x.ma_xa.includes(query)
  )
})

const selectedTinhObj = computed(() => tinhThanh.value.find(t => t.ma_tinh === selectedTinh.value) || null)
const selectedXaObj = computed(() => xaPhuong.value.find(x => x.xa_id === form.xa_id) || null)

const form = reactive({
  ma_buu_cuc: '',
  ten_buu_cuc: '',
  xa_id: '',
  loai_buu_cuc: 'kho',
  dia_chi: '',
  so_dien_thoai: '',
  lat: null,
  lng: null,
})

const maBuuCucSuffix = ref('')

watch([() => form.xa_id, () => form.loai_buu_cuc], ([newXaId, newLoai]) => {
  if (newXaId) {
    let suffix = maBuuCucSuffix.value
    if (!suffix || ['01', '02', '03'].includes(suffix)) {
      if (newLoai === 'kho') suffix = '01'
      else if (newLoai === 'phat') suffix = '02'
      else if (newLoai === 'hub') suffix = '03'
      maBuuCucSuffix.value = suffix
    }
  }
})

watch([() => form.xa_id, maBuuCucSuffix], ([newXaId, newSuffix]) => {
  const xa = xaPhuong.value.find(x => x.xa_id === newXaId)
  if (xa && xa.ma_xa && newSuffix && newSuffix.length === 2) {
    form.ma_buu_cuc = `${xa.ma_xa}${newSuffix}`
  } else {
    form.ma_buu_cuc = ''
  }
})

const loaiBuuCucOptions = [
  { value: 'kho', label: '🏭 Kho trung tâm', desc: 'Kho chính, tổng kho tập kết điều phối bưu phẩm' },
  { value: 'phat', label: '📦 Điểm phát giao hàng', desc: 'Điểm nhận phát hàng trực tiếp cho người nhận' },
  { value: 'hub', label: '🔄 Hub trung chuyển', desc: 'Trung tâm phân loại và chuyển tiếp bưu phẩm trung gian' },
]

onMounted(async () => {
  loading.value = true
  try {
    const { data } = await danhMucApi.tinhThanh()
    tinhThanh.value = data.data
  } catch (err) {
    message.value = { type: 'error', text: 'Lỗi tải danh sách tỉnh thành' }
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (diaChiDebounceTimer) {
    clearTimeout(diaChiDebounceTimer)
    diaChiDebounceTimer = null
  }
})

async function loadXaPhuong() {
  if (!selectedTinh.value) {
    xaPhuong.value = []
    return
  }
  try {
    const { data } = await danhMucApi.xaPhuong(selectedTinh.value)
    xaPhuong.value = data.data
  } catch (err) {
    message.value = { type: 'error', text: 'Lỗi tải danh sách xã phường' }
  }
}

function clearTinh() {
  searchTinh.value = ''
  selectedTinh.value = ''
  xaPhuong.value = []
  form.xa_id = ''
  searchXa.value = ''
  showTinhDropdown.value = false
  showXaDropdown.value = false
}

function clearXa() {
  form.xa_id = ''
  searchXa.value = ''
  showXaDropdown.value = false
}

function handleTinhTyping() {
  showTinhDropdown.value = true
  if (selectedTinhObj.value && searchTinh.value.trim() !== selectedTinhObj.value.ten_tinh) {
    selectedTinh.value = ''
    xaPhuong.value = []
    form.xa_id = ''
    searchXa.value = ''
  }
}

async function selectTinh(t) {
  selectedTinh.value = t.ma_tinh
  searchTinh.value = t.ten_tinh
  showTinhDropdown.value = false

  xaPhuong.value = []
  form.xa_id = ''
  searchXa.value = ''

  await loadXaPhuong()
}

function handleXaTyping() {
  showXaDropdown.value = true
  if (selectedXaObj.value && searchXa.value.trim() !== selectedXaObj.value.ten_xa) {
    form.xa_id = ''
  }
}

function selectXa(x) {
  form.xa_id = x.xa_id
  searchXa.value = x.ten_xa
  showXaDropdown.value = false
}

function clearDiaChiSuggestions() {
  showDiaChiDropdown.value = false
  diaChiSuggestions.value = []
}

function handleDiaChiTyping() {
  const query = form.dia_chi.trim()

  form.lat = null
  form.lng = null

  if (!query || query.length < 2) {
    clearDiaChiSuggestions()
    return
  }

  showDiaChiDropdown.value = true

  if (diaChiDebounceTimer) clearTimeout(diaChiDebounceTimer)
  diaChiDebounceTimer = setTimeout(() => {
    fetchDiaChiSuggestions(query)
  }, 400)
}

async function fetchDiaChiSuggestions(query) {
  const currentSeq = ++diaChiRequestSeq
  searchingDiaChi.value = true

  try {
    const { data } = await danhMucApi.autocompleteDiaChi(query, 10)
    if (currentSeq !== diaChiRequestSeq) return

    diaChiSuggestions.value = data.data || []
    showDiaChiDropdown.value = diaChiSuggestions.value.length > 0
  } catch (err) {
    if (currentSeq !== diaChiRequestSeq) return
    clearDiaChiSuggestions()
  } finally {
    if (currentSeq === diaChiRequestSeq) {
      searchingDiaChi.value = false
    }
  }
}

async function selectDiaChiSuggestion(item) {
  form.dia_chi = item.display || item.name || ''
  clearDiaChiSuggestions()

  if (!item.ref_id) return

  geocoding.value = true
  try {
    const { data } = await danhMucApi.placeDetail(item.ref_id)
    const details = data.data

    if (details?.display) form.dia_chi = details.display
    if (details?.coordinates) {
      form.lat = details.coordinates.lat
      form.lng = details.coordinates.lng
    }
  } catch (err) {
    form.lat = null
    form.lng = null
  } finally {
    geocoding.value = false
  }
}

async function handleGeocode() {
  if (!form.dia_chi.trim()) {
    message.value = { type: 'error', text: 'Vui lòng nhập địa chỉ trước' }
    return
  }

  geocoding.value = true
  message.value = { type: '', text: '' }

  try {
    const { data: result } = await danhMucApi.geocode({ dia_chi: form.dia_chi })

    form.lat = result.data.coordinates.lat
    form.lng = result.data.coordinates.lng
    if (result.data.standardizedAddress) {
      form.dia_chi = result.data.standardizedAddress
    }

    message.value = {
      type: 'success',
      text: `✓ Định vị thành công: ${result.data.coordinates.lat.toFixed(6)}, ${result.data.coordinates.lng.toFixed(6)}`
    }
  } catch (err) {
    const errorMsg = err.response?.data?.message || err.message || 'Không thể geocode địa chỉ'
    message.value = { type: 'error', text: errorMsg }
  } finally {
    geocoding.value = false
  }
}

async function ensureCoordinatesFromAddress() {
  if (!form.dia_chi.trim()) return true
  if (form.lat !== null && form.lng !== null) return true

  geocoding.value = true
  try {
    const { data: result } = await danhMucApi.geocode({ dia_chi: form.dia_chi })
    form.lat = result.data.coordinates.lat
    form.lng = result.data.coordinates.lng
    if (result.data.standardizedAddress) {
      form.dia_chi = result.data.standardizedAddress
    }
    return true
  } catch (err) {
    const errorMsg = err.response?.data?.message || 'Không thể tự động chuyển địa chỉ thành tọa độ'
    message.value = { type: 'error', text: errorMsg }
    return false
  } finally {
    geocoding.value = false
  }
}

function validateForm() {
  if (!form.ma_buu_cuc.trim()) return 'Mã bưu cục là bắt buộc'
  if (form.ma_buu_cuc.length !== 7) return 'Mã bưu cục phải đúng 7 ký tự'
  if (!/^\d{7}$/.test(form.ma_buu_cuc)) return 'Mã bưu cục chỉ được chứa chữ số'
  if (!form.ten_buu_cuc.trim()) return 'Tên bưu cục là bắt buộc'
  if (!form.xa_id) return 'Vui lòng chọn xã/phường'
  if (!form.loai_buu_cuc) return 'Vui lòng chọn loại bưu cục'
  return null
}

async function handleSubmit() {
  const error = validateForm()
  if (error) {
    message.value = { type: 'error', text: error }
    return
  }

  submitting.value = true
  message.value = { type: '', text: '' }

  try {
    const readyToSave = await ensureCoordinatesFromAddress()
    if (!readyToSave) return

    await danhMucApi.createBuuCuc(form)
    message.value = { type: 'success', text: 'Thêm bưu cục thành công!' }
    
    Object.assign(form, {
      ma_buu_cuc: '',
      ten_buu_cuc: '',
      xa_id: '',
      loai_buu_cuc: 'kho',
      dia_chi: '',
      so_dien_thoai: '',
      lat: null,
      lng: null,
    })
    maBuuCucSuffix.value = ''
    selectedTinh.value = ''
    xaPhuong.value = []

    setTimeout(() => {
      router.push('/danh-muc')
    }, 1500)
  } catch (err) {
    const errorMsg = err.response?.data?.message || err.message || 'Lỗi khi thêm bưu cục'
    message.value = { type: 'error', text: errorMsg }
  } finally {
    submitting.value = false
  }
}

function goBack() {
  router.push('/danh-muc')
}
</script>

<template>
  <div class="animate-fade-in space-y-6">
    <!-- Header -->
    <div class="page-header">
      <div class="flex items-center gap-3">
        <button
          @click="goBack"
          class="p-2 hover:bg-surface-200 rounded-xl transition-all"
          title="Quay lại"
        >
          <ArrowLeft :size="18" class="text-surface-600" />
        </button>
        <div>
          <h1 class="page-title">Thêm bưu cục mới</h1>
          <p class="text-sm text-surface-500 mt-1 font-semibold">Tạo mới điểm bưu cục, tổng kho hoặc hub chuyển tiếp thông tin địa lý</p>
        </div>
      </div>
    </div>

    <!-- Loading layout -->
    <div v-if="loading" class="flex justify-center py-20 card">
      <div class="w-7 h-7 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
    </div>

    <!-- Form layout -->
    <div v-else class="max-w-3xl">
      <div class="card p-6 sm:p-8 space-y-6">
        
        <!-- Status message banners -->
        <Transition name="fade">
          <div
            v-if="message.text"
            class="p-4 rounded-xl flex gap-3 items-start border"
            :class="message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'"
          >
            <component
              :is="message.type === 'success' ? Check : AlertCircle"
              :size="16"
              class="shrink-0 mt-0.5"
            />
            <p class="text-xs font-bold">
              {{ message.text }}
            </p>
          </div>
        </Transition>

        <form @submit.prevent="handleSubmit" class="space-y-5">
          <!-- 2 Columns Grid: Tỉnh & Huyện -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- Tỉnh thành -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">
                Tỉnh / Thành phố *
              </label>
              <div class="relative">
                <Search :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
                <input
                  v-model="searchTinh"
                  @input="handleTinhTyping"
                  @focus="showTinhDropdown = true"
                  @blur="setTimeout(() => showTinhDropdown = false, 200)"
                  type="text"
                  class="input-base !pl-10 text-xs font-semibold w-full"
                  placeholder="Gõ tìm kiếm tỉnh/thành phố..."
                  autocomplete="off"
                />
                <button
                  v-if="searchTinh"
                  @click="clearTinh"
                  type="button"
                  class="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-surface-200 rounded transition-colors"
                >
                  <X :size="14" class="text-surface-600" />
                </button>

                <Transition name="fade">
                  <div
                    v-if="showTinhDropdown"
                    class="absolute top-full left-0 right-0 mt-1 bg-white border border-surface-200 rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto"
                  >
                    <div v-if="filteredTinh.length === 0" class="p-3 text-xs text-surface-400 font-semibold">
                      Không tìm thấy dữ liệu phù hợp
                    </div>
                    <div
                      v-for="t in filteredTinh.slice(0, 30)"
                      :key="t.tinh_id"
                      @click="selectTinh(t)"
                      class="p-3 hover:bg-brand-50/40 cursor-pointer border-b border-surface-100 last:border-b-0 transition-colors"
                    >
                      <p class="font-bold text-xs text-surface-800">{{ t.ten_tinh }}</p>
                      <p class="text-[9px] text-surface-400 font-bold font-mono mt-0.5">Mã vùng: {{ t.ma_tinh }}</p>
                    </div>
                  </div>
                </Transition>
              </div>
              <p class="text-[9px] font-bold uppercase tracking-widest text-brand-600" v-if="selectedTinh">
                ✓ Đã chọn: {{ selectedTinhObj?.ten_tinh }}
              </p>
            </div>

            <!-- Xã phường -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">
                Xã / Phường / Thị trấn *
              </label>
              <div class="relative">
                <Search :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
                <input
                  v-model="searchXa"
                  @input="handleXaTyping"
                  @focus="showXaDropdown = true"
                  @blur="setTimeout(() => showXaDropdown = false, 200)"
                  type="text"
                  class="input-base !pl-10 text-xs font-semibold w-full"
                  placeholder="Chọn xã/phường..."
                  autocomplete="off"
                  :disabled="!selectedTinh"
                />
                <button
                  v-if="searchXa"
                  @click="clearXa"
                  type="button"
                  class="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-surface-200 rounded transition-colors"
                >
                  <X :size="14" class="text-surface-600" />
                </button>

                <Transition name="fade">
                  <div
                    v-if="showXaDropdown && selectedTinh"
                    class="absolute top-full left-0 right-0 mt-1 bg-white border border-surface-200 rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto"
                  >
                    <div v-if="filteredXa.length === 0" class="p-3 text-xs text-surface-400 font-semibold">
                      Không tìm thấy dữ liệu phù hợp
                    </div>
                    <div
                      v-for="x in filteredXa.slice(0, 30)"
                      :key="x.xa_id"
                      @click="selectXa(x)"
                      class="p-3 hover:bg-brand-50/40 cursor-pointer border-b border-surface-100 last:border-b-0 transition-colors"
                    >
                      <p class="font-bold text-xs text-surface-800">{{ x.ten_xa }}</p>
                      <p class="text-[9px] text-surface-400 font-bold font-mono mt-0.5">Mã phường xã: {{ x.ma_xa }}</p>
                    </div>
                  </div>
                </Transition>
              </div>
              <p class="text-[9px] font-bold uppercase tracking-widest text-brand-600" v-if="form.xa_id">
                ✓ Đã chọn: {{ selectedXaObj?.ten_xa }}
              </p>
            </div>
          </div>

          <!-- Địa chỉ -->
          <div class="space-y-1.5">
            <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Địa chỉ chi tiết (Định vị bản đồ)</label>
            <div class="flex gap-2">
              <div class="relative flex-1">
                <input
                  v-model="form.dia_chi"
                  @input="handleDiaChiTyping"
                  @focus="showDiaChiDropdown = diaChiSuggestions.length > 0"
                  @blur="setTimeout(() => showDiaChiDropdown = false, 200)"
                  type="text"
                  class="input-base text-xs font-semibold w-full"
                  placeholder="VD: số 2 Lê Thạch, Tràng Tiền, Hoàn Kiếm, Hà Nội"
                  autocomplete="off"
                />

                <Transition name="fade">
                  <div
                    v-if="showDiaChiDropdown"
                    class="absolute top-full left-0 right-0 mt-1 bg-white border border-surface-200 rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto"
                  >
                    <div v-if="searchingDiaChi" class="p-3 text-xs text-surface-400 font-semibold">Đang tìm dữ liệu địa chỉ...</div>
                    <div v-else-if="diaChiSuggestions.length === 0" class="p-3 text-xs text-surface-400 font-semibold">Không tìm thấy địa chỉ gợi ý</div>
                    <div
                      v-for="item in diaChiSuggestions"
                      :key="item.ref_id"
                      @click="selectDiaChiSuggestion(item)"
                      class="p-3 hover:bg-brand-50/40 cursor-pointer border-b border-surface-100 last:border-b-0 transition-colors"
                    >
                      <p class="font-bold text-xs text-surface-800">{{ item.display }}</p>
                    </div>
                  </div>
                </Transition>
              </div>

              <button
                type="button"
                @click="handleGeocode"
                :disabled="geocoding || !form.dia_chi.trim()"
                class="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm shadow-brand-100"
              >
                <component :is="geocoding ? Loader : MapPin" :size="13" :class="geocoding && 'animate-spin'" />
                <span>{{ geocoding ? 'Đang lấy...' : 'Định vị' }}</span>
              </button>
            </div>
          </div>

          <!-- Coordinates Display -->
          <Transition name="fade">
            <div v-if="form.lat && form.lng" class="p-4 bg-emerald-50/50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/20 rounded-xl space-y-1.5">
              <p class="text-[10px] font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-1">
                <Compass :size="12" /> Kết quả định vị địa lý GPS
              </p>
              <p class="text-xs font-mono font-bold text-emerald-800 dark:text-zinc-200">
                Vĩ độ: {{ form.lat.toFixed(6) }} | Kinh độ: {{ form.lng.toFixed(6) }}
              </p>
            </div>
          </Transition>

          <!-- 2 Columns Grid: Mã bưu cục & Tên -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- Mã bưu cục -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">
                Mã bưu cục tự động (7 số) *
              </label>
              <div class="flex items-center">
                <div class="h-[42px] px-3.5 bg-surface-100 border border-surface-200 border-r-0 rounded-l-xl font-mono text-sm font-bold text-surface-500 flex items-center justify-center">
                  {{ selectedXaObj?.ma_xa || '_____' }}
                </div>
                <input
                  v-model="maBuuCucSuffix"
                  type="text"
                  class="input-base rounded-l-none font-mono text-sm tracking-widest font-bold flex-1 h-[42px]"
                  placeholder="2 số cuối, VD: 01"
                  maxlength="2"
                  @input="maBuuCucSuffix = maBuuCucSuffix.replace(/[^0-9]/g, '')"
                  required
                />
              </div>
            </div>

            <!-- Tên bưu cục -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">
                Tên bưu cục *
              </label>
              <input
                v-model="form.ten_buu_cuc"
                type="text"
                class="input-base text-xs font-semibold"
                placeholder="VD: Bưu cục Cầu Giấy Trung tâm"
                required
              />
            </div>
          </div>

          <!-- Loại bưu cục Options selection cards -->
          <div class="space-y-1.5">
            <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">
              Loại bưu cục hệ thống *
            </label>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label v-for="opt in loaiBuuCucOptions" :key="opt.value" 
                class="flex items-start gap-3 p-3.5 border-2 rounded-xl cursor-pointer hover:bg-surface-50/50 transition-colors"
                :class="form.loai_buu_cuc === opt.value ? 'border-brand-500 bg-brand-50/40 shadow-sm' : 'border-surface-200'"
              >
                <input
                  type="radio"
                  :value="opt.value"
                  v-model="form.loai_buu_cuc"
                  class="mt-0.5 sr-only"
                />
                <div class="space-y-1">
                  <p class="font-bold text-xs text-surface-800 flex items-center gap-1.5">
                    <Landmark :size="12" class="text-brand-500" />
                    {{ opt.label }}
                  </p>
                  <p class="text-[10px] leading-relaxed text-surface-400 font-semibold">{{ opt.desc }}</p>
                </div>
              </label>
            </div>
          </div>

          <!-- Số điện thoại -->
          <div class="space-y-1.5">
            <label class="block text-xs font-bold text-surface-500 uppercase tracking-wider">Số điện thoại hotline</label>
            <div class="relative">
              <Phone :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                v-model="form.so_dien_thoai"
                type="tel"
                class="input-base !pl-10 text-xs font-semibold"
                placeholder="VD: 02431234567"
              />
            </div>
          </div>

          <!-- Form Actions buttons -->
          <div class="flex flex-col sm:flex-row gap-3 pt-3 border-t border-surface-200/50">
            <button
              type="button"
              @click="goBack"
              class="btn-secondary flex-1 font-bold text-xs !py-3"
              :disabled="submitting"
            >
              Hủy bỏ & Quay về
            </button>
            <button
              type="submit"
              class="btn-primary flex-1 font-bold text-xs !py-3 flex items-center justify-center gap-1.5 shadow-md shadow-brand-100"
              :disabled="submitting"
            >
              <span v-if="submitting" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>{{ submitting ? 'Đang khởi tạo...' : 'Xác nhận thêm bưu cục' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
