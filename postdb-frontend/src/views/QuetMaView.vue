<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { quetMaApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import StatusBadge from '@/components/shared/StatusBadge.vue'
import BarcodeScanner from '@/components/shared/BarcodeScanner.vue'
import { 
  ScanLine, CheckCircle2, XCircle, Send, Camera, 
  Volume2, VolumeX, RefreshCw, MapPin, Box, Boxes, 
  ClipboardList, Clock, ArrowRightLeft, AlertCircle, HelpCircle
} from 'lucide-vue-next'

const auth = useAuthStore()

const form = reactive({
  ma_van_don: '',
  loai_quet:  '',
  ghi_chu:    '',
})
const loading      = ref(false)
const result       = ref(null)   // { success, message, data }
const showScanner  = ref(false)  // modal camera
const sessionHistory = ref([])   // tối đa 10 đơn quét gần nhất
const settingSound = ref(true)
const settingSpeech = ref(true)

const phanLoaiData = ref(null)
const phanLoaiLoading = ref(false)
const viewMode = ref('khu_vuc') // khu_vuc hoặc loai_hang
const expandedRows = ref(new Set())
let focusInterval = null

// Callback khi scanner đọc được mã
function onScanned(code) {
  form.ma_van_don = code.trim()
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

const options = computed(() => LOAI_QUET_OPTIONS[auth.role] || LOAI_QUET_OPTIONS.ADMIN)

// Audio context để phát âm báo beep khi quét
let audioCtx = null
function playBeep(success) {
  if (!settingSound.value) return
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    
    if (success) {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, audioCtx.currentTime)
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15)
      osc.start()
      osc.stop(audioCtx.currentTime + 0.15)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(150, audioCtx.currentTime)
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3)
      osc.start()
      osc.stop(audioCtx.currentTime + 0.3)
    }
  } catch (e) {
    console.error('Lỗi phát âm báo:', e)
  }
}

// Phát giọng đọc hướng dẫn
function speakText(text) {
  if (!settingSpeech.value) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'vi-VN'
    const voices = window.speechSynthesis.getVoices()
    const viVoice = voices.find(v => v.lang.includes('vi') || v.lang.includes('VI'))
    if (viVoice) {
      utterance.voice = viVoice
    }
    utterance.rate = 1.05
    window.speechSynthesis.speak(utterance)
  } catch (e) {
    console.error('Lỗi đọc chỉ dẫn:', e)
  }
}

// Báo cáo thống kê
async function loadPhanLoai() {
  phanLoaiLoading.value = true
  try {
    const res = await quetMaApi.phanLoai()
    phanLoaiData.value = res.data.data
  } catch (e) {
    console.error('Phân loại lỗi:', e)
  } finally {
    phanLoaiLoading.value = false
  }
}

function toggleRow(key) {
  if (expandedRows.value.has(key)) expandedRows.value.delete(key)
  else expandedRows.value.add(key)
}

async function handleScan() {
  if (!form.ma_van_don || !form.loai_quet) {
    result.value = { success: false, message: 'Vui lòng nhập mã vận đơn và chọn loại quét' }
    playBeep(false)
    speakText('Thiếu thông tin')
    return
  }
  loading.value = true
  result.value  = null
  const scannedCode = form.ma_van_don.trim()
  try {
    const res = await quetMaApi.quet({ ...form, ma_van_don: scannedCode })
    const payload = res.data.data
    result.value = { success: true, message: res.data.message, data: payload }
    
    playBeep(true)
    
    let speechMsg = ''
    if (payload.buu_cuc_dich_id && payload.buu_cuc_hien_tai_id) {
      if (payload.buu_cuc_dich_id === payload.buu_cuc_hien_tai_id) {
        speechMsg = 'Đơn giao cục bộ'
      } else {
        const province = payload.khu_vuc?.ten_tinh || ''
        speechMsg = province ? `Đi ${province}` : 'Đi ngoại tỉnh'
      }
    } else {
      speechMsg = 'Quét thành công'
    }
    speakText(speechMsg)
    
    // Lưu lịch sử quét trong phiên
    const historyItem = {
      ma_van_don: scannedCode,
      loai_quet: form.loai_quet,
      time: new Date().toLocaleTimeString('vi-VN'),
      success: true,
      message: res.data.message,
      buu_cuc_dich: payload.buu_cuc_dich,
      khu_vuc: payload.khu_vuc,
      buu_cuc_dich_id: payload.buu_cuc_dich_id,
      buu_cuc_hien_tai_id: payload.buu_cuc_hien_tai_id,
      trang_thai_moi: payload.trang_thai_moi_label,
      raw_data: payload
    }
    sessionHistory.value.unshift(historyItem)
    if (sessionHistory.value.length > 10) {
      sessionHistory.value.pop()
    }
    
    form.ma_van_don = ''
    form.ghi_chu    = ''
    
    if (auth.role !== 'SHIPPER') {
      loadPhanLoai()
    }
  } catch (e) {
    console.error('Quét mã error:', e)
    const errMessage = e.response?.data?.message || e.message || 'Quét thất bại'
    result.value = { success: false, message: errMessage }
    playBeep(false)
    speakText('Lỗi quét mã')
    
    const historyItem = {
      ma_van_don: scannedCode,
      loai_quet: form.loai_quet,
      time: new Date().toLocaleTimeString('vi-VN'),
      success: false,
      message: errMessage,
      trang_thai_moi: 'Lỗi',
    }
    sessionHistory.value.unshift(historyItem)
    if (sessionHistory.value.length > 10) {
      sessionHistory.value.pop()
    }
  } finally {
    loading.value = false
    focusInput()
  }
}

// Auto focus
function focusInput() {
  document.querySelector('#ma-input')?.focus()
}

function forceFocus() {
  if (showScanner.value) return
  const activeEl = document.activeElement
  const tags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON']
  if (activeEl && tags.includes(activeEl.tagName)) {
    if (activeEl.id !== 'ma-input') return
  }
  focusInput()
}

function handlePageClick(e) {
  if (showScanner.value) return
  const path = e.composedPath()
  const hasInteractive = path.some(el => {
    return el.tagName && ['BUTTON', 'A', 'INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
  })
  if (!hasInteractive) {
    nextTick(() => {
      focusInput()
    })
  }
}

function handleGlobalKeydown(e) {
  if (showScanner.value) return
  
  // Phím tắt đổi tác vụ quét
  const keyMap = { 'F1': 0, 'F2': 1, 'F3': 2, 'F4': 3, 'F5': 4 }
  if (keyMap[e.key] !== undefined) {
    e.preventDefault()
    const idx = keyMap[e.key]
    if (options.value[idx]) {
      form.loai_quet = options.value[idx].value
      playBeep(true)
      const cleanLabel = options.value[idx].label.replace(/[^a-zA-Z0-9ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỶỷỸỹđ\s]/g, '').trim()
      speakText(cleanLabel)
      focusInput()
    }
    return
  }
  
  if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
    const activeEl = document.activeElement
    const tags = ['INPUT', 'TEXTAREA', 'SELECT']
    if (activeEl && tags.includes(activeEl.tagName)) {
      return
    }
    focusInput()
  }
}

function toggleSound() {
  settingSound.value = !settingSound.value
  localStorage.setItem('quet_ma_setting_sound', settingSound.value)
  playBeep(true)
}

function toggleSpeech() {
  settingSpeech.value = !settingSpeech.value
  localStorage.setItem('quet_ma_setting_speech', settingSpeech.value)
  if (settingSpeech.value) {
    speakText('Bật chỉ dẫn')
  }
}

function selectHistoryItem(item) {
  if (item.success) {
    result.value = { success: true, message: item.message, data: item.raw_data }
  } else {
    result.value = { success: false, message: item.message }
  }
  focusInput()
}

function openScanner() {
  if (!form.loai_quet) {
    result.value = { success: false, message: 'Vui lòng chọn loại quét trước khi mở camera' }
    return
  }
  showScanner.value = true
}

onMounted(() => {
  const sSound = localStorage.getItem('quet_ma_setting_sound')
  if (sSound !== null) settingSound.value = sSound === 'true'
  const sSpeech = localStorage.getItem('quet_ma_setting_speech')
  if (sSpeech !== null) settingSpeech.value = sSpeech === 'true'
  
  if (auth.role === 'KHO' || auth.role === 'ADMIN') {
    loadPhanLoai()
  }
  
  if (options.value && options.value.length > 0) {
    form.loai_quet = options.value[0].value
  }
  
  focusInput()
  document.addEventListener('keydown', handleGlobalKeydown)
  document.addEventListener('click', handlePageClick)
  focusInterval = setInterval(() => forceFocus(), 1000)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleGlobalKeydown)
  document.removeEventListener('click', handlePageClick)
  if (focusInterval) clearInterval(focusInterval)
})

const displayList = computed(() => {
  if (!phanLoaiData.value) return []
  return viewMode.value === 'khu_vuc'
    ? phanLoaiData.value.theo_khu_vuc
    : phanLoaiData.value.theo_loai_hang
})
</script>

<template>
  <div class="animate-fade-in max-w-7xl mx-auto space-y-6">
    <!-- Header -->
    <div class="page-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="page-title text-2xl font-extrabold md:text-3xl text-zinc-900 dark:text-white">Quét mã vận đơn</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Cập nhật hành trình & phân loại bưu phẩm tự động</p>
      </div>
      <!-- Settings toolbar -->
      <div class="flex items-center gap-3 bg-white/60 dark:bg-slate-800/40 backdrop-blur border border-zinc-200 dark:border-slate-700/50 p-2 rounded-2xl shadow-sm">
        <div class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Trợ lý quét</span>
        </div>
        <button
          @click="toggleSound"
          :class="settingSound ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-500/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border-transparent'"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all shadow-sm"
          type="button"
        >
          <span>{{ settingSound ? '🔊 Âm báo: BẬT' : '🔇 Âm báo: TẮT' }}</span>
        </button>
        <button
          @click="toggleSpeech"
          :class="settingSpeech ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-500/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border-transparent'"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all shadow-sm"
          type="button"
        >
          <span>🗣️ Đọc tuyến: {{ settingSpeech ? 'BẬT' : 'TẮT' }}</span>
        </button>
      </div>
    </div>

    <!-- Main grid -->
    <div class="grid grid-cols-1" :class="(auth.role === 'KHO' || auth.role === 'ADMIN') ? 'lg:grid-cols-12 gap-6' : ''">
      <!-- Left side (Scanner + History) -->
      <div :class="(auth.role === 'KHO' || auth.role === 'ADMIN') ? 'lg:col-span-7 space-y-6' : 'space-y-6'">
        <!-- Input & Action selectors card -->
        <div class="card p-6 space-y-5">
          <!-- Selection of active task -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                1. Chọn tác vụ quét
              </label>
              <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">Nhấn F1 - F5 để đổi nhanh</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              <button
                v-for="(opt, idx) in options"
                :key="opt.value"
                @click="form.loai_quet = opt.value; focusInput();"
                :class="form.loai_quet === opt.value
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-sm font-bold scale-[1.02]'
                  : 'border-zinc-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-slate-800/60'"
                class="flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all duration-200"
                type="button"
              >
                <span class="text-lg mb-1">{{ opt.label.split(' ')[0] }}</span>
                <span class="text-[10px] leading-tight font-semibold uppercase tracking-wider">{{ opt.label.substring(opt.label.indexOf(' ') + 1) }}</span>
                <span class="text-[9px] font-mono opacity-50 mt-1">F{{ idx + 1 }}</span>
              </button>
            </div>
          </div>

          <!-- Barcode scanner input -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              2. Nhập hoặc quét mã vạch
            </label>
            <div class="flex gap-2">
              <div class="relative flex-1">
                <ScanLine :size="18" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  id="ma-input"
                  v-model="form.ma_van_don"
                  @keyup.enter="handleScan"
                  class="input-base !pl-10 !pr-14 font-mono text-sm tracking-widest bg-zinc-50/50"
                  placeholder="Nhấp vào đây hoặc dùng máy quét..."
                  maxlength="19"
                  autocomplete="off"
                />
                <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-zinc-400 bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-zinc-200 dark:border-slate-700">
                  {{ form.ma_van_don.length }}/19
                </span>
              </div>
              <button
                @click="openScanner"
                class="btn-secondary !px-4 h-[46px] gap-1.5"
                title="Mở camera quét mã"
                type="button"
              >
                <Camera :size="18" />
              </button>
            </div>
          </div>

          <!-- Note (optional) -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Ghi chú (tuỳ chọn)</label>
            <input v-model="form.ghi_chu" class="input-base !py-2.5 text-xs" placeholder="Ghi chú giao hàng, lý do thất bại..." />
          </div>

          <!-- Confirm button -->
          <button
            @click="handleScan"
            :disabled="loading || !form.ma_van_don || !form.loai_quet"
            class="btn-primary w-full !py-3 flex items-center justify-center gap-2 shadow-indigo-100"
            type="button"
          >
            <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <Send v-else :size="16" />
            <span>{{ loading ? 'Đang xử lý...' : 'Xác nhận quét mã' }}</span>
          </button>
        </div>

        <!-- Redesigned High-Visibility Result & Routing Panel -->
        <Transition name="slide-up">
          <div v-if="result" class="card overflow-hidden">
            <!-- Header bar for scan status -->
            <div :class="result.success ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-rose-500/10 border-rose-500/20'" class="px-5 py-3 border-b flex items-center justify-between">
              <div class="flex items-center gap-2">
                <CheckCircle2 v-if="result.success" :size="18" class="text-emerald-500" />
                <XCircle v-else :size="18" class="text-rose-500" />
                <span class="text-xs font-bold uppercase tracking-wide" :class="result.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">
                  {{ result.success ? 'Cập nhật thành công' : 'Lỗi xử lý đơn' }}
                </span>
              </div>
              <span class="text-[10px] font-semibold text-zinc-400 font-mono">{{ new Date().toLocaleTimeString('vi-VN') }}</span>
            </div>

            <!-- Content body -->
            <div class="p-6">
              <template v-if="result.success && result.data">
                <!-- Large classification visual router box -->
                <div 
                  :class="result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id
                    ? 'bg-emerald-50 dark:bg-emerald-500/5 border-emerald-200/60 dark:border-emerald-500/15'
                    : 'bg-indigo-50/70 dark:bg-indigo-500/5 border-indigo-200/60 dark:border-indigo-500/15'"
                  class="rounded-2xl p-5 border text-center mb-6 relative overflow-hidden group transition-all duration-300"
                >
                  <div class="absolute -right-6 -bottom-6 opacity-[0.03] dark:opacity-[0.06] group-hover:scale-110 transition-transform duration-500">
                    <Boxes :size="120" />
                  </div>
                  
                  <span class="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border mb-3 inline-block"
                    :class="result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id
                      ? 'bg-emerald-100/50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-500/10'
                      : 'bg-indigo-100/50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-200/60 dark:border-indigo-500/10'"
                  >
                    {{ result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id ? 'LOCAL — Giao cục bộ' : 'TRANSIT — Hàng chuyển tiếp' }}
                  </span>

                  <!-- Target Destination Large Text -->
                  <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight"
                    :class="result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id ? 'text-emerald-800 dark:text-emerald-400' : 'text-indigo-800 dark:text-indigo-400'"
                  >
                    {{ result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id ? 'GIAO NỘI CỤC' : (result.data.khu_vuc?.ten_tinh || 'NGOẠI TỈNH') }}
                  </h2>
                  
                  <!-- Classification recommendation instruction -->
                  <p class="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-2.5">
                    Hướng dẫn phân loại: 
                    <span class="font-bold underline" :class="result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id ? 'text-emerald-700 dark:text-emerald-400' : 'text-indigo-700 dark:text-indigo-400'">
                      {{ result.data.buu_cuc_dich_id === result.data.buu_cuc_hien_tai_id ? 'Xếp sang khu vực chờ SHIPPER phát hàng nội tỉnh' : `Đưa vào kệ hàng trung chuyển đi ${result.data.khu_vuc?.ten_tinh || 'tỉnh tương ứng'}` }}
                    </span>
                  </p>
                </div>

                <!-- Info fields grid -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                  <div class="bg-zinc-50 dark:bg-slate-800/30 p-3 rounded-xl border border-zinc-100 dark:border-slate-700/30">
                    <p class="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider mb-1">Mã vận đơn</p>
                    <p class="text-sm font-mono font-bold text-zinc-800 dark:text-zinc-200">{{ result.data.ma_van_don }}</p>
                  </div>
                  <div class="bg-zinc-50 dark:bg-slate-800/30 p-3 rounded-xl border border-zinc-100 dark:border-slate-700/30">
                    <p class="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider mb-1">Bưu cục đích</p>
                    <p class="text-sm text-zinc-800 dark:text-zinc-200 truncate" :title="result.data.buu_cuc_dich">{{ result.data.buu_cuc_dich || 'Chưa cấu hình' }}</p>
                  </div>
                  <div class="bg-zinc-50 dark:bg-slate-800/30 p-3 rounded-xl border border-zinc-100 dark:border-slate-700/30">
                    <p class="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider mb-1">Trạng thái mới</p>
                    <div class="mt-0.5">
                      <StatusBadge :status="result.data.trang_thai_moi" />
                    </div>
                  </div>
                  <div class="bg-zinc-50 dark:bg-slate-800/30 p-3 rounded-xl border border-zinc-100 dark:border-slate-700/30">
                    <p class="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider mb-1">Nơi nhận & Liên hệ</p>
                    <p class="text-sm text-zinc-800 dark:text-zinc-200 truncate">
                      {{ result.data.nguoi_nhan || 'Không tên' }} ({{ result.data.sdt_nguoi_nhan || 'N/A' }})
                    </p>
                  </div>
                  <div class="sm:col-span-2 bg-zinc-50 dark:bg-slate-800/30 p-3 rounded-xl border border-zinc-100 dark:border-slate-700/30">
                    <p class="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider mb-1">Ghi chú & Vị trí hiện tại</p>
                    <p class="text-xs text-zinc-700 dark:text-zinc-300">
                      {{ result.data.vi_tri_hien_tai }}
                      <span v-if="result.data.loai_hang?.ten_loai" class="ml-2 px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-slate-700 text-[10px] font-bold">
                        {{ result.data.loai_hang.ten_loai }}
                      </span>
                    </p>
                  </div>
                </div>
              </template>

              <!-- Failed message display -->
              <template v-else>
                <div class="bg-rose-50 dark:bg-rose-500/5 rounded-2xl p-5 border border-rose-200/60 dark:border-rose-500/15 text-center">
                  <div class="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
                    <AlertCircle :size="24" />
                  </div>
                  <h4 class="text-sm font-bold text-rose-800 dark:text-rose-400">Không thể thực hiện tác vụ</h4>
                  <p class="text-xs text-rose-600 dark:text-rose-400 mt-2 font-medium">{{ result.message }}</p>
                  <p class="text-[10px] text-zinc-400 dark:text-zinc-500 mt-3">Kiểm tra lại trạng thái đơn hàng hiện tại hoặc mã vạch</p>
                </div>
              </template>
            </div>
          </div>
        </Transition>

        <!-- Session Scan History Table -->
        <div class="card p-6 space-y-4">
          <div class="flex items-center justify-between border-b pb-3 border-zinc-100 dark:border-slate-700/40">
            <div class="flex items-center gap-2">
              <Clock :size="18" class="text-zinc-500" />
              <h3 class="text-sm font-extrabold text-zinc-800 dark:text-white">Lịch sử quét trong phiên</h3>
            </div>
            <span class="text-[10px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 font-bold border border-zinc-200 dark:border-slate-700">
              {{ sessionHistory.length }} lượt
            </span>
          </div>

          <div v-if="sessionHistory.length > 0" class="overflow-x-auto">
            <table class="table-base min-w-[500px]">
              <thead>
                <tr>
                  <th class="!px-3 !py-2.5 text-[10px]">Thời gian</th>
                  <th class="!px-3 !py-2.5 text-[10px]">Mã vận đơn</th>
                  <th class="!px-3 !py-2.5 text-[10px]">Tác vụ</th>
                  <th class="!px-3 !py-2.5 text-[10px]">Điểm đến</th>
                  <th class="!px-3 !py-2.5 text-[10px]">Trạng thái cập nhật</th>
                  <th class="!px-3 !py-2.5 text-[10px] text-right">Đối soát</th>
                </tr>
              </thead>
              <tbody>
                <tr 
                  v-for="(item, index) in sessionHistory" 
                  :key="index"
                  @click="selectHistoryItem(item)"
                  class="cursor-pointer group hover:bg-zinc-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td class="!px-3 !py-2.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">{{ item.time }}</td>
                  <td class="!px-3 !py-2.5 font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                    {{ item.ma_van_don }}
                  </td>
                  <td class="!px-3 !py-2.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    {{ (options.find(o => o.value === item.loai_quet)?.label || item.loai_quet).split(' ').slice(1).join(' ') }}
                  </td>
                  <td class="!px-3 !py-2.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    <span v-if="item.success">
                      {{ item.buu_cuc_dich_id === item.buu_cuc_hien_tai_id ? '📍 Giao Local' : (item.khu_vuc?.ten_tinh || 'Ngoại tỉnh') }}
                    </span>
                    <span v-else class="text-rose-500">Thất bại</span>
                  </td>
                  <td class="!px-3 !py-2.5 text-[11px]">
                    <span 
                      :class="item.success ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50' : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200/50'"
                      class="px-2 py-0.5 rounded-md border text-[10px] font-bold inline-block"
                    >
                      {{ item.trang_thai_moi }}
                    </span>
                  </td>
                  <td class="!px-3 !py-2.5 text-right">
                    <span class="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                      Chi tiết →
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div v-else class="p-6 text-center text-zinc-400 dark:text-zinc-500 bg-zinc-50/50 dark:bg-slate-800/10 rounded-xl border border-dashed border-zinc-200 dark:border-slate-800">
            <ClipboardList :size="24" class="mx-auto mb-2 opacity-30 text-zinc-400" />
            <p class="text-xs font-semibold">Chưa có lượt quét nào trong phiên</p>
            <p class="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">Các đơn quét trong phiên hiện tại sẽ xuất hiện ở đây để đối soát nhanh</p>
          </div>
        </div>
      </div>

      <!-- Right side (Warehouse Inventory Classification Statistics) -->
      <!-- Only shown for role KHO and ADMIN -->
      <div v-if="auth.role === 'KHO' || auth.role === 'ADMIN'" class="lg:col-span-5 space-y-6">
        <div class="card p-6 space-y-5">
          <!-- Statistics header -->
          <div class="flex items-center justify-between border-b pb-3 border-zinc-100 dark:border-slate-700/40">
            <div>
              <h3 class="text-sm font-extrabold text-zinc-800 dark:text-white flex items-center gap-2">
                <Boxes :size="18" class="text-indigo-600 dark:text-indigo-400" />
                <span>Bảng phân loại tại kho</span>
              </h3>
              <p class="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold mt-0.5">Tổng số đơn chờ phân chia</p>
            </div>
            <button
              @click="loadPhanLoai"
              :disabled="phanLoaiLoading"
              class="p-2 rounded-xl bg-zinc-50 dark:bg-slate-800 hover:bg-zinc-100 dark:hover:bg-slate-700 text-zinc-500 dark:text-zinc-400 transition-all border border-zinc-200 dark:border-slate-700 shadow-sm"
              title="Làm mới bảng phân loại"
              type="button"
            >
              <RefreshCw :size="14" :class="{ 'animate-spin': phanLoaiLoading }" />
            </button>
          </div>

          <!-- Total count display -->
          <div class="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-2xl p-4 shadow-md flex items-center justify-between relative overflow-hidden">
            <div class="absolute -right-4 -bottom-4 opacity-10">
              <Boxes :size="96" />
            </div>
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-widest text-indigo-100">Đơn hàng cần phân chia</p>
              <h4 class="text-2xl font-extrabold mt-1">
                {{ phanLoaiLoading ? '...' : (phanLoaiData?.tong_don || 0) }}
                <span class="text-xs font-semibold text-indigo-200">bưu gửi</span>
              </h4>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-extrabold backdrop-blur">
              Trạng thái: Tồn kho
            </span>
          </div>

          <!-- Tabs View Mode (Khu vực / Loại hàng) -->
          <div class="flex bg-zinc-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              @click="viewMode = 'khu_vuc'"
              :class="viewMode === 'khu_vuc' ? 'bg-white dark:bg-slate-700 text-zinc-800 dark:text-white shadow-sm' : 'text-zinc-500 dark:text-zinc-400'"
              class="flex-1 py-1.5 rounded-lg text-xs font-bold transition-all text-center"
              type="button"
            >
              Theo tỉnh đích
            </button>
            <button
              @click="viewMode = 'loai_hang'"
              :class="viewMode === 'loai_hang' ? 'bg-white dark:bg-slate-700 text-zinc-800 dark:text-white shadow-sm' : 'text-zinc-500 dark:text-zinc-400'"
              class="flex-1 py-1.5 rounded-lg text-xs font-bold transition-all text-center"
              type="button"
            >
              Theo loại hàng
            </button>
          </div>

          <!-- Loading state -->
          <div v-if="phanLoaiLoading && !phanLoaiData" class="py-12 text-center">
            <div class="w-8 h-8 border-3 border-indigo-500/20 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
            <p class="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Đang đồng bộ dữ liệu tồn kho...</p>
          </div>

          <!-- Stats List -->
          <div v-else-if="displayList.length > 0" class="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            <div 
              v-for="item in displayList" 
              :key="viewMode === 'khu_vuc' ? item.ma_tinh : item.ma_loai"
              class="rounded-xl border border-zinc-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-800/20 overflow-hidden transition-all hover:border-zinc-300 dark:hover:border-slate-700 shadow-sm"
            >
              <!-- Parent Row -->
              <div 
                @click="toggleRow(viewMode === 'khu_vuc' ? item.ma_tinh : item.ma_loai)"
                class="flex items-center gap-3 p-3.5 cursor-pointer hover:bg-zinc-50/40 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div class="p-2 rounded-xl bg-zinc-100 dark:bg-slate-800 text-zinc-500 dark:text-zinc-400 shrink-0">
                  <MapPin v-if="viewMode === 'khu_vuc'" :size="15" />
                  <Box v-else :size="15" />
                </div>
                <div class="flex-1 min-w-0">
                  <h5 class="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 truncate">
                    {{ viewMode === 'khu_vuc' ? item.ten_tinh : item.ten_loai }}
                  </h5>
                  <p class="text-[9px] text-zinc-400 dark:text-zinc-500 font-semibold mt-0.5 uppercase tracking-wider font-mono">
                    MÃ: {{ viewMode === 'khu_vuc' ? item.ma_tinh : item.ma_loai }}
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-1 text-[11px] font-extrabold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700 rounded-lg shadow-sm">
                    {{ item.tong }}
                  </span>
                  <span class="text-[10px] text-zinc-400 transition-transform duration-200" :class="{ 'rotate-180': expandedRows.has(viewMode === 'khu_vuc' ? item.ma_tinh : item.ma_loai) }">
                    ▼
                  </span>
                </div>
              </div>

              <!-- Expanded Detail Sub-rows -->
              <div 
                v-if="expandedRows.has(viewMode === 'khu_vuc' ? item.ma_tinh : item.ma_loai)" 
                class="bg-zinc-50/50 dark:bg-slate-900/20 border-t border-zinc-100 dark:border-slate-800 p-2.5 space-y-1.5"
              >
                <!-- If viewMode is khu_vuc (Provinces), show sub-items by cargo type -->
                <template v-if="viewMode === 'khu_vuc'">
                  <div 
                    v-for="sub in item.theo_loai_hang" 
                    :key="sub.ma_loai + sub.trang_thai"
                    class="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-800 border border-zinc-200 dark:border-slate-700/50 text-[11px] shadow-sm"
                  >
                    <div class="flex items-center gap-2">
                      <span class="text-xs">{{ sub.icon_emoji }}</span>
                      <span class="font-bold text-zinc-700 dark:text-zinc-300">{{ sub.ten_loai }}</span>
                      <span class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-zinc-400 border border-zinc-200 dark:border-slate-700 font-semibold">{{ sub.trang_thai }}</span>
                    </div>
                    <span class="font-extrabold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 rounded border">{{ sub.so_luong }} đơn</span>
                  </div>
                </template>
                
                <!-- If viewMode is loai_hang (Cargo type), show sub-items by Province destination -->
                <template v-else>
                  <div 
                    v-for="sub in item.theo_khu_vuc" 
                    :key="sub.ma_tinh + sub.trang_thai"
                    class="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-800 border border-zinc-200 dark:border-slate-700/50 text-[11px] shadow-sm"
                  >
                    <div class="flex items-center gap-2">
                      <MapPin :size="11" class="text-indigo-500" />
                      <span class="font-bold text-zinc-700 dark:text-zinc-300">{{ sub.ten_tinh }}</span>
                      <span class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 text-zinc-400 border border-zinc-200 dark:border-slate-700 font-semibold">{{ sub.trang_thai }}</span>
                    </div>
                    <span class="font-extrabold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 rounded border">{{ sub.so_luong }} đơn</span>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <!-- Empty state -->
          <div v-else-if="!phanLoaiLoading" class="py-10 text-center text-zinc-400 dark:text-zinc-500">
            <Boxes :size="32" class="mx-auto mb-2 opacity-30 text-indigo-500" />
            <p class="text-xs font-bold text-zinc-700 dark:text-zinc-300">Đã phân loại xong tất cả</p>
            <p class="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">Không tồn đọng bưu gửi chưa phân phối tại kho này</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Barcode Scanner Modal -->
    <BarcodeScanner
      v-model="showScanner"
      @scanned="onScanned"
    />
  </div>
</template>
