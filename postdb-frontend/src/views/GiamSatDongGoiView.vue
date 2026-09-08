<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { dongGoiApi } from '@/services/api'
import {
  Camera, Video, StopCircle, RefreshCw, CheckCircle,
  AlertTriangle, Loader2, Search, ArrowRight, Package, Film, Image as ImageIcon
} from 'lucide-vue-next'

const maVanDon = ref('')
const loading = ref(false)
const order = ref(null)
const error = ref('')
const success = ref('')

// Camera references
const videoElement = ref(null)
const stream = ref(null)
const isCameraActive = ref(false)
const isRecording = ref(false)

// MediaRecorder variables
let mediaRecorder = null
let recordedChunks = []
const recordingSeconds = ref(0)
let timerInterval = null

async function startCamera() {
  error.value = ''
  try {
    const constraints = {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'environment' // Rear camera on mobile, default on PC
      },
      audio: false // No audio needed for packaging proof
    }
    
    stream.value = await navigator.mediaDevices.getUserMedia(constraints)
    if (videoElement.value) {
      videoElement.value.srcObject = stream.value
      isCameraActive.value = true
    }
  } catch (err) {
    console.error('Lỗi khởi động camera:', err)
    error.value = 'Không thể truy cập camera. Vui lòng cấp quyền truy cập webcam cho trình duyệt.'
  }
}

function stopCamera() {
  if (stream.value) {
    stream.value.getTracks().forEach(track => track.stop())
    stream.value = null
  }
  isCameraActive.value = false
  isRecording.value = false
  clearInterval(timerInterval)
}



// Search Order
async function handleSearch() {
  if (!maVanDon.value.trim()) return
  loading.value = true
  error.value = ''
  success.value = ''
  order.value = null
  
  try {
    const { data } = await dongGoiApi.getDetail(maVanDon.value.trim())
    if (data.success) {
      order.value = data.data
      if (!isCameraActive.value) {
        await startCamera()
      }
    } else {
      error.value = data.message || 'Không tìm thấy đơn hàng'
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Lỗi khi tải thông tin đơn hàng'
  } finally {
    loading.value = false
  }
}

// Media Recording functions
function startRecording() {
  if (!stream.value) return
  
  recordedChunks = []
  isRecording.value = true
  recordingSeconds.value = 0
  
  // Set up MediaRecorder
  try {
    const options = { mimeType: 'video/webm;codecs=vp9' }
    mediaRecorder = new MediaRecorder(stream.value, options)
  } catch (e) {
    try {
      const options = { mimeType: 'video/webm;codecs=vp8' }
      mediaRecorder = new MediaRecorder(stream.value, options)
    } catch (e2) {
      mediaRecorder = new MediaRecorder(stream.value)
    }
  }
  
  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      recordedChunks.push(event.data)
    }
  }
  
  mediaRecorder.start(1000) // chunk every 1 second
  
  // Start timer
  timerInterval = setInterval(() => {
    recordingSeconds.value++
  }, 1000)
}

function formatTime(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0')
  const s = (secs % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

// Capture current video frame as photo Blob
function capturePhotoBlob() {
  return new Promise((resolve) => {
    if (!videoElement.value) return resolve(null)
    
    const canvas = document.createElement('canvas')
    canvas.width = videoElement.value.videoWidth || 1280
    canvas.height = videoElement.value.videoHeight || 720
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoElement.value, 0, 0, canvas.width, canvas.height)
    
    canvas.toBlob((blob) => {
      resolve(blob)
    }, 'image/jpeg', 0.9)
  })
}

// Complete Recording & Upload
async function completePackaging() {
  if (!mediaRecorder || mediaRecorder.state === 'inactive') return
  
  loading.value = true
  error.value = ''
  
  // Stop recording and wait for video blob
  mediaRecorder.onstop = async () => {
    clearInterval(timerInterval)
    isRecording.value = false
    
    const videoBlob = new Blob(recordedChunks, { type: 'video/webm' })
    const photoBlob = await capturePhotoBlob()
    
    if (!photoBlob) {
      error.value = 'Lỗi chụp ảnh minh chứng.'
      loading.value = false
      return
    }
    
    // Upload files to Backend
    try {
      const formData = new FormData()
      formData.append('hinh_anh_dong_goi', photoBlob, 'label.jpg')
      formData.append('video_dong_goi', videoBlob, 'packing.webm')
      
      const { data } = await dongGoiApi.xacNhan(order.value.ma_van_don, formData)
      
      if (data.success) {
        success.value = `Đơn hàng ${order.value.ma_van_don} đã được đóng gói và lưu minh chứng thành công!`
        order.value = null
        maVanDon.value = ''
      } else {
        error.value = data.message || 'Lỗi xác nhận đóng gói'
      }
    } catch (err) {
      console.error(err)
      error.value = err.response?.data?.message || 'Có lỗi xảy ra khi tải minh chứng lên server.'
    } finally {
      loading.value = false
    }
  }
  
  mediaRecorder.stop()
}

onMounted(() => {
  startCamera()
})

onUnmounted(() => {
  stopCamera()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Header Page -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-display font-extrabold text-surface-900 dark:text-primary tracking-tight">
          Giám sát Đóng gói Thông minh
        </h1>
        <p class="text-sm text-surface-500 dark:text-on-surface-variant mt-1">
          Ghi hình quá trình đóng gói sản phẩm bằng camera webcam và chụp nhãn vận đơn làm đối chứng giao nhận.
        </p>
      </div>
    </div>

    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      <!-- Left: Camera Live Stream & Control (8 Cols) -->
      <div class="lg:col-span-8 space-y-4">
        <div class="relative aspect-video rounded-3xl bg-black overflow-hidden shadow-lg border border-surface-200/50 dark:border-outline-variant/10">
          
          <!-- Live Video Stream -->
          <video 
            ref="videoElement" 
            autoplay 
            playsinline 
            muted 
            class="w-full h-full object-cover"
          ></video>
          


          <!-- Recording Indicator Overlay -->
          <div 
            v-if="isRecording" 
            class="absolute top-4 left-4 flex items-center gap-2 bg-red-600/90 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-md backdrop-blur-sm animate-pulse"
          >
            <span class="w-2.5 h-2.5 bg-white rounded-full"></span>
            <span>ĐANG GHI HÌNH</span>
            <span class="border-l border-white/20 pl-2 font-mono">{{ formatTime(recordingSeconds) }}</span>
          </div>

          <!-- Camera Inactive State -->
          <div 
            v-if="!isCameraActive" 
            class="absolute inset-0 flex flex-col items-center justify-center text-surface-400 bg-surface-950 p-6 text-center"
          >
            <Camera :size="48" class="text-surface-600 mb-3 animate-bounce" />
            <p class="text-base font-semibold text-white">Camera đang tắt</p>
            <p class="text-xs text-surface-500 max-w-sm mt-1">Vui lòng bấm nút bên dưới để cấp quyền và khởi chạy camera giám sát.</p>
            <button @click="startCamera" class="mt-4 btn-primary flex items-center gap-2 font-bold py-2.5 px-4 text-xs rounded-xl shadow-lg">
              <RefreshCw :size="14" /> Khởi chạy Camera
            </button>
          </div>
        </div>

        <!-- Camera Controls -->
        <div class="flex items-center justify-between p-4 bg-white dark:bg-surface-container/40 dark:backdrop-blur-md border border-surface-200/50 dark:border-outline-variant/10 rounded-2xl shadow-sm">
          <div class="flex items-center gap-3">
            <span class="flex h-3.5 w-3.5 relative">
              <span 
                class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                :class="isCameraActive ? 'bg-emerald-400' : 'bg-rose-400'"
              ></span>
              <span 
                class="relative inline-flex rounded-full h-3.5 w-3.5"
                :class="isCameraActive ? 'bg-emerald-500' : 'bg-rose-500'"
              ></span>
            </span>
            <span class="text-sm font-semibold text-surface-700 dark:text-on-surface">
              Trạng thái Camera: {{ isCameraActive ? 'Sẵn sàng' : 'Không hoạt động' }}
            </span>
          </div>
          
          <div class="flex items-center gap-2">
            <button 
              v-if="isCameraActive" 
              @click="stopCamera" 
              class="btn-secondary !px-4 !py-2 text-xs rounded-xl font-bold"
            >
              Tắt Camera
            </button>
            <button 
              v-else 
              @click="startCamera" 
              class="btn-primary !px-4 !py-2 text-xs rounded-xl font-bold"
            >
              Bật Camera
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Scan Barcode & Order Verification (4 Cols) -->
      <div class="lg:col-span-4 space-y-6">
        
        <!-- Scan Barcode Form -->
        <div class="p-6 bg-white dark:bg-surface-container/40 dark:backdrop-blur-md border border-surface-200/50 dark:border-outline-variant/10 rounded-3xl shadow-sm space-y-4">
          <h2 class="text-sm font-bold text-surface-900 dark:text-primary uppercase tracking-wider">
            Quét mã vận đơn
          </h2>
          
          <form @submit.prevent="handleSearch" class="flex gap-2">
            <div class="relative flex-1">
              <input
                v-model="maVanDon"
                type="text"
                placeholder="Nhập mã vận đơn (19 số)..."
                class="w-full text-sm pl-9 pr-3 py-2.5 rounded-xl border border-surface-300 dark:border-outline-variant/20 bg-surface-50 dark:bg-surface-container-low/50 dark:text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-500"
                :disabled="loading || isRecording"
              />
              <Search :size="16" class="absolute left-3 top-3.5 text-surface-400" />
            </div>
            <button
              type="submit"
              class="btn-primary flex items-center justify-center shrink-0 w-11 h-11 rounded-xl shadow-md"
              :disabled="loading || isRecording"
            >
              <Loader2 v-if="loading" :size="18" class="animate-spin text-white" />
              <ArrowRight v-else :size="18" class="text-white" />
            </button>
          </form>

          <!-- Alert boxes -->
          <div v-if="error" class="flex gap-3 p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/25 text-rose-600 dark:text-rose-400">
            <AlertTriangle :size="18" class="shrink-0 mt-0.5" />
            <p class="text-xs font-semibold leading-relaxed">{{ error }}</p>
          </div>

          <div v-if="success" class="flex gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
            <CheckCircle :size="18" class="shrink-0 mt-0.5" />
            <p class="text-xs font-semibold leading-relaxed">{{ success }}</p>
          </div>
        </div>

        <!-- Packing Details -->
        <div 
          v-if="order" 
          class="p-6 bg-white dark:bg-surface-container/40 dark:backdrop-blur-md border border-surface-200/50 dark:border-outline-variant/10 rounded-3xl shadow-sm space-y-5"
        >
          <div class="flex items-center justify-between border-b border-surface-100 dark:border-outline-variant/10 pb-4">
            <div class="flex items-center gap-2">
              <Package :size="18" class="text-brand-500" />
              <h2 class="text-sm font-bold text-surface-900 dark:text-primary">Đơn hàng sẵn sàng</h2>
            </div>
            <span class="text-[10px] font-mono font-bold bg-surface-100 dark:bg-surface-container-high/60 px-2 py-0.5 rounded text-surface-600 dark:text-on-surface">
              {{ order.trang_thai }}
            </span>
          </div>

          <!-- Order Info Grid -->
          <div class="space-y-3.5 text-xs">
            <div class="flex justify-between">
              <span class="text-surface-400">Mã vận đơn:</span>
              <span class="font-mono font-bold text-surface-800 dark:text-on-surface">{{ order.ma_van_don }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-400">Người nhận:</span>
              <span class="font-semibold text-surface-800 dark:text-on-surface">{{ order.ten_nguoi_nhan }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-400">Loại hàng:</span>
              <span class="font-bold text-brand-600 dark:text-brand-indigo">{{ order.ten_loai_hang }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-400">Trọng lượng lý thuyết:</span>
              <span class="font-semibold text-surface-800 dark:text-on-surface">{{ order.trong_luong_thuc }} kg</span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-400">Dịch vụ giao:</span>
              <span class="font-semibold text-surface-800 dark:text-on-surface">{{ order.ten_dich_vu }}</span>
            </div>
          </div>

          <!-- Video recording actions -->
          <div class="pt-4 border-t border-surface-100 dark:border-outline-variant/10 space-y-3">
            <button
              v-if="!isRecording"
              @click="startRecording"
              class="w-full btn-primary flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs shadow-md"
              :disabled="loading || !isCameraActive"
            >
              <Video :size="16" /> Bắt đầu ghi hình đóng gói
            </button>
            
            <button
              v-else
              @click="completePackaging"
              class="w-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs shadow-md transition-colors"
              :disabled="loading"
            >
              <StopCircle :size="16" class="animate-pulse" />
              <span>Chụp ảnh nhãn & Hoàn thành</span>
            </button>
          </div>
        </div>

        <!-- Guide Panel when no order is scanned -->
        <div 
          v-else 
          class="p-6 bg-surface-50 dark:bg-surface-container-low/20 border border-dashed border-surface-300 dark:border-outline-variant/20 rounded-3xl text-center p-8 space-y-3"
        >
          <div class="w-12 h-12 rounded-2xl bg-surface-100 dark:bg-surface-container-high/40 flex items-center justify-center mx-auto text-surface-400">
            <Search :size="20" />
          </div>
          <h3 class="text-xs font-bold text-surface-800 dark:text-on-surface uppercase tracking-wider">Chờ thông tin đơn hàng</h3>
          <p class="text-xs text-surface-400 max-w-xs mx-auto leading-relaxed">
            Nhập hoặc quét mã vạch 19 chữ số trên hộp đơn hàng để tải thông tin đóng gói và kích hoạt camera ghi bằng chứng đóng gói.
          </p>
        </div>

      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-primary:disabled, .btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
