<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, computed } from 'vue'
import { danhMucApi } from '@/services/api'
import { ArrowLeft, Check, AlertCircle, MapPin, Loader, Search, X } from 'lucide-vue-next'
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

const loaiBuuCucOptions = [
  { value: 'kho', label: '🏭 Kho trung tâm', desc: 'Kho chính, nơi tập kết hàng hóa' },
  { value: 'phat', label: '📦 Điểm phát', desc: 'Điểm phát hàng cho khách hàng' },
  { value: 'hub', label: '🔄 Hub trung chuyển', desc: 'Trung tâm chuyển tiếp giữa các kho' },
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

// Geocode address to coordinates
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
      text: `✓ Tìm được tọa độ: ${result.data.coordinates.lat.toFixed(6)}, ${result.data.coordinates.lng.toFixed(6)}`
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
    
    // Reset form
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
    selectedTinh.value = ''
    xaPhuong.value = []

    // Redirect after 1.5s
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
  <div class="animate-fade-in">
    <!-- Header -->
    <div class="page-header mb-6">
      <div class="flex items-center gap-3">
        <button
          @click="goBack"
          class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          title="Quay lại"
        >
          <ArrowLeft :size="20" class="text-slate-600" />
        </button>
        <div>
          <h1 class="page-title">Thêm bưu cục mới</h1>
          <p class="text-sm text-slate-500 mt-0.5">Thêm bưu cục (kho, điểm phát, hub) vào hệ thống</p>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex justify-center py-16">
      <div class="w-6 h-6 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin" />
    </div>

    <!-- Form -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Main form -->
      <div class="lg:col-span-2">
        <div class="card p-6">
          <!-- Message -->
          <Transition name="fade">
            <div
              v-if="message.text"
              class="mb-6 p-4 rounded-lg flex gap-3 items-start"
              :class="
                message.type === 'success'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              "
            >
              <component
                :is="message.type === 'success' ? Check : AlertCircle"
                :size="18"
                :class="
                  message.type === 'success'
                    ? 'text-green-600 flex-shrink-0 mt-0.5'
                    : 'text-red-600 flex-shrink-0 mt-0.5'
                "
              />
              <p :class="message.type === 'success' ? 'text-green-700' : 'text-red-700'" class="text-sm">
                {{ message.text }}
              </p>
            </div>
          </Transition>

          <form @submit.prevent="handleSubmit" class="space-y-5">
            <!-- Tỉnh thành -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">
                Tỉnh / Thành phố <span class="text-red-500">*</span>
              </label>
              <div class="relative">
                <Search :size="16" class="absolute left-3 top-3 text-slate-400 pointer-events-none" />
                <input
                  v-model="searchTinh"
                  @input="handleTinhTyping"
                  @focus="showTinhDropdown = true"
                  @blur="setTimeout(() => showTinhDropdown = false, 200)"
                  type="text"
                  class="input-base pl-9 pr-10 w-full"
                  placeholder="Gõ để tìm tỉnh/thành phố..."
                  autocomplete="off"
                />
                <button
                  v-if="searchTinh"
                  @click="clearTinh"
                  type="button"
                  class="absolute right-2 top-2 p-1.5 hover:bg-slate-100 rounded transition-colors"
                  title="Xóa"
                >
                  <X :size="16" class="text-slate-600" />
                </button>

                <Transition name="fade">
                  <div
                    v-if="showTinhDropdown"
                    class="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto"
                  >
                    <div v-if="filteredTinh.length === 0" class="p-3 text-sm text-slate-500">
                      Không tìm thấy tỉnh/thành phố phù hợp
                    </div>
                    <div
                      v-for="t in filteredTinh.slice(0, 30)"
                      :key="t.tinh_id"
                      @click="selectTinh(t)"
                      class="p-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-b-0 transition-colors"
                    >
                      <p class="font-medium text-sm text-slate-800">{{ t.ten_tinh }}</p>
                      <p class="text-xs text-slate-500 mt-0.5">Mã: {{ t.ma_tinh }}</p>
                    </div>
                  </div>
                </Transition>
              </div>
              <p class="text-xs text-slate-500 mt-1.5">
                {{ selectedTinh ? '✓ Đã chọn: ' + (selectedTinhObj?.ten_tinh || '') : 'Chọn tỉnh/thành phố từ gợi ý bên dưới' }}
              </p>
            </div>

            <!-- Xã phường -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">
                Xã / Phường <span class="text-red-500">*</span>
              </label>
              <div class="relative">
                <Search :size="16" class="absolute left-3 top-3 text-slate-400 pointer-events-none" />
                <input
                  v-model="searchXa"
                  @input="handleXaTyping"
                  @focus="showXaDropdown = true"
                  @blur="setTimeout(() => showXaDropdown = false, 200)"
                  type="text"
                  class="input-base pl-9 pr-10 w-full"
                  placeholder="Gõ để tìm xã/phường..."
                  autocomplete="off"
                  :disabled="!selectedTinh"
                />
                <button
                  v-if="searchXa"
                  @click="clearXa"
                  type="button"
                  class="absolute right-2 top-2 p-1.5 hover:bg-slate-100 rounded transition-colors"
                  title="Xóa"
                >
                  <X :size="16" class="text-slate-600" />
                </button>

                <Transition name="fade">
                  <div
                    v-if="showXaDropdown && selectedTinh"
                    class="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto"
                  >
                    <div v-if="filteredXa.length === 0" class="p-3 text-sm text-slate-500">
                      Không tìm thấy xã/phường phù hợp
                    </div>
                    <div
                      v-for="x in filteredXa.slice(0, 30)"
                      :key="x.xa_id"
                      @click="selectXa(x)"
                      class="p-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-b-0 transition-colors"
                    >
                      <p class="font-medium text-sm text-slate-800">{{ x.ten_xa }}</p>
                      <p class="text-xs text-slate-500 mt-0.5">Mã: {{ x.ma_xa }}</p>
                    </div>
                  </div>
                </Transition>
              </div>
              <p class="text-xs text-slate-500 mt-1.5">
                {{ form.xa_id ? '✓ Đã chọn: ' + (selectedXaObj?.ten_xa || '') : 'Chọn xã/phường từ gợi ý bên dưới' }}
              </p>
            </div>

            <!-- Địa chỉ -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">Địa chỉ</label>
              <div class="flex gap-2">
                <div class="relative flex-1">
                  <input
                    v-model="form.dia_chi"
                    @input="handleDiaChiTyping"
                    @focus="showDiaChiDropdown = diaChiSuggestions.length > 0"
                    @blur="setTimeout(() => showDiaChiDropdown = false, 200)"
                    type="text"
                    class="input-base w-full"
                    placeholder="VD: 123 Phố Huế, Ba Đình, Hà Nội"
                    autocomplete="off"
                  />

                  <Transition name="fade">
                    <div
                      v-if="showDiaChiDropdown"
                      class="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto"
                    >
                      <div v-if="searchingDiaChi" class="p-3 text-sm text-slate-500">Đang tìm gợi ý...</div>
                      <div v-else-if="diaChiSuggestions.length === 0" class="p-3 text-sm text-slate-500">Không có gợi ý phù hợp</div>
                      <div
                        v-for="item in diaChiSuggestions"
                        :key="item.ref_id"
                        @click="selectDiaChiSuggestion(item)"
                        class="p-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-b-0 transition-colors"
                      >
                        <p class="font-medium text-sm text-slate-800">{{ item.display }}</p>
                        <p v-if="item.ref_id" class="text-xs text-slate-500 mt-0.5">ref_id: {{ item.ref_id }}</p>
                      </div>
                    </div>
                  </Transition>
                </div>

                <button
                  type="button"
                  @click="handleGeocode"
                  :disabled="geocoding || !form.dia_chi.trim()"
                  class="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                >
                  <component :is="geocoding ? Loader : MapPin" :size="16" :class="geocoding && 'animate-spin'" />
                  {{ geocoding ? 'Đang...' : 'Geocode' }}
                </button>
              </div>
              <p class="text-xs text-slate-500 mt-1.5">Nhập địa chỉ rồi nhấn "Geocode" để lấy tọa độ (tùy chọn)</p>
            </div>

            <!-- Coordinates Display -->
            <Transition name="fade">
              <div v-if="form.lat && form.lng" class="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div class="flex items-start gap-3">
                  <MapPin :size="18" class="text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div class="text-sm">
                    <p class="font-semibold text-emerald-900">✓ Tọa độ đã xác định</p>
                    <p class="text-emerald-700 font-mono text-xs mt-1">
                      Latitude: {{ form.lat.toFixed(6) }} | Longitude: {{ form.lng.toFixed(6) }}
                    </p>
                  </div>
                </div>
              </div>
            </Transition>

            <!-- Mã bưu cục -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">
                Mã bưu cục <span class="text-red-500">*</span>
              </label>
              <input
                v-model="form.ma_buu_cuc"
                type="text"
                class="input-base font-mono text-lg tracking-widest"
                placeholder="0000101"
                maxlength="7"
                @input="form.ma_buu_cuc = form.ma_buu_cuc.replace(/[^0-9]/g, '')"
                required
              />
              <p class="text-xs text-slate-500 mt-1.5">
                7 chữ số: 5 số mã xã + 2 số loại kho
                <br />
                <span class="font-mono text-slate-600">01=Kho TT | 02=Điểm phát | 03=Hub</span>
              </p>
            </div>

            <!-- Tên bưu cục -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">
                Tên bưu cục <span class="text-red-500">*</span>
              </label>
              <input
                v-model="form.ten_buu_cuc"
                type="text"
                class="input-base"
                placeholder="VD: Kho Cầu Giấy Trung tâm"
                required
              />
              <p class="text-xs text-slate-500 mt-1.5">Tên dễ nhận biết cho nhân viên và khách hàng</p>
            </div>

            <!-- Loại bưu cục -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">
                Loại bưu cục <span class="text-red-500">*</span>
              </label>
              <div class="space-y-2">
                <label v-for="opt in loaiBuuCucOptions" :key="opt.value" class="flex items-start gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors"
                  :class="form.loai_buu_cuc === opt.value ? 'border-brand-500 bg-brand-50' : ''"
                >
                  <input
                    type="radio"
                    :value="opt.value"
                    v-model="form.loai_buu_cuc"
                    class="mt-0.5 w-4 h-4"
                  />
                  <div>
                    <p class="font-medium text-slate-800">{{ opt.label }}</p>
                    <p class="text-xs text-slate-500">{{ opt.desc }}</p>
                  </div>
                </label>
              </div>
            </div>

            <!-- Số điện thoại -->
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">Số điện thoại</label>
              <input
                v-model="form.so_dien_thoai"
                type="tel"
                class="input-base"
                placeholder="VD: 024 1234 5678"
              />
              <p class="text-xs text-slate-500 mt-1.5">Số điện thoại liên hệ (tùy chọn)</p>
            </div>

            <!-- Buttons -->
            <div class="flex gap-3 pt-4">
              <button
                type="button"
                @click="goBack"
                class="btn-secondary flex-1"
                :disabled="submitting"
              >
                Quay lại
              </button>
              <button
                type="submit"
                class="btn-primary flex-1"
                :disabled="submitting"
                :class="submitting && 'opacity-50 cursor-not-allowed'"
              >
                <span v-if="submitting" class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                {{ submitting ? 'Đang thêm...' : 'Thêm bưu cục' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Info panel -->
      <div class="lg:col-span-1">
        <div class="card p-5 bg-gradient-to-br from-blue-50 to-slate-50 border border-blue-200">
          <h3 class="font-semibold text-slate-800 mb-4">💡 Hướng dẫn</h3>
          <div class="space-y-4 text-sm">
            <div>
              <p class="font-medium text-slate-700 mb-1">Mã bưu cục</p>
              <p class="text-slate-600 text-xs leading-relaxed">
                Mã bưu cục gồm 7 chữ số: 5 chữ số đầu là mã xã/phường, 2 chữ số cuối là mã loại kho (01, 02, 03)
              </p>
            </div>
            <div>
              <p class="font-medium text-slate-700 mb-1">Loại bưu cục</p>
              <ul class="text-slate-600 text-xs space-y-1.5">
                <li>• <strong>Kho TT:</strong> Kho trung tâm tập kết hàng hóa</li>
                <li>• <strong>Điểm phát:</strong> Điểm phát hàng cuối cùng</li>
                <li>• <strong>Hub:</strong> Trung tâm chuyển tiếp</li>
              </ul>
            </div>
            <div class="bg-white p-3 rounded-lg border border-blue-100">
              <p class="text-slate-600 text-xs"><strong>Lưu ý:</strong> Các thông tin được đánh dấu <span class="text-red-500">*</span> là bắt buộc</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
