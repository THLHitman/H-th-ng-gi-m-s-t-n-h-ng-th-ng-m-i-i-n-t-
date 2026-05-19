<script setup>
import { ref, onUnmounted, watch } from 'vue'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { Camera, X, RefreshCw, ZapOff } from 'lucide-vue-next'

const props = defineProps({
  modelValue: Boolean, // v-model để điều khiển mở/đóng
})
const emit = defineEmits(['update:modelValue', 'scanned'])

// ── Refs ─────────────────────────────────────────────────────
const videoEl      = ref(null)
const codeReader   = ref(null)
const cameras      = ref([])       // danh sách thiết bị camera
const selectedCam  = ref(null)     // deviceId đang dùng
const scanning     = ref(false)
const error        = ref('')
const lastResult   = ref('')
const flashOn      = ref(false)
const videoStream  = ref(null)

// ── Khởi động scanner ────────────────────────────────────────
async function startScanner(deviceId = null) {
  error.value = ''
  scanning.value = true
  lastResult.value = ''

  try {
    codeReader.value = new BrowserMultiFormatReader()

    // Lấy danh sách camera lần đầu
    if (!cameras.value.length) {
      const devices = await BrowserMultiFormatReader.listVideoInputDevices()
      cameras.value = devices
      // Ưu tiên camera sau (back camera)
      const backCam = devices.find(d =>
        /back|rear|environment/i.test(d.label)
      )
      selectedCam.value = deviceId || backCam?.deviceId || devices[0]?.deviceId || null
    } else {
      selectedCam.value = deviceId || selectedCam.value
    }

    if (!selectedCam.value && !cameras.value.length) {
      throw new Error('Không tìm thấy camera trên thiết bị')
    }

    // Bắt đầu decode liên tục
    const controls = await codeReader.value.decodeFromVideoDevice(
      selectedCam.value,
      videoEl.value,
      (result, err, ctrl) => {
        if (result) {
          const text = result.getText()
          if (text && text !== lastResult.value) {
            lastResult.value = text
            // Rung (nếu thiết bị hỗ trợ)
            if (navigator.vibrate) navigator.vibrate(80)
            ctrl.stop()
            scanning.value = false
            emit('scanned', text)
            closeModal()
          }
        }
        // Bỏ qua lỗi "không tìm thấy mã" thông thường (xảy ra mỗi frame)
        if (err && err.name !== 'NotFoundException') {
          console.warn('ZXing decode warn:', err)
        }
      }
    )

    // Lưu stream để điều khiển flash
    videoStream.value = videoEl.value?.srcObject

  } catch (e) {
    scanning.value = false
    if (e.name === 'NotAllowedError') {
      error.value = 'Trình duyệt bị từ chối quyền camera. Vui lòng cấp quyền và thử lại.'
    } else if (e.name === 'NotFoundError') {
      error.value = 'Không tìm thấy camera.'
    } else {
      error.value = e.message || 'Không thể khởi động camera'
    }
  }
}

// ── Đổi camera ───────────────────────────────────────────────
async function switchCamera(deviceId) {
  await stopScanner()
  await startScanner(deviceId)
}

// ── Flash / Torch ─────────────────────────────────────────────
async function toggleFlash() {
  try {
    const track = videoStream.value?.getVideoTracks?.()?.[0]
    if (!track) return
    const capabilities = track.getCapabilities?.()
    if (!capabilities?.torch) {
      error.value = 'Thiết bị không hỗ trợ đèn flash'
      return
    }
    flashOn.value = !flashOn.value
    await track.applyConstraints({ advanced: [{ torch: flashOn.value }] })
  } catch {
    error.value = 'Không thể bật đèn flash'
  }
}

// ── Dừng scanner ─────────────────────────────────────────────
async function stopScanner() {
  if (codeReader.value) {
    try { codeReader.value.reset?.() } catch { /* ignore */ }
    codeReader.value = null
  }
  if (videoEl.value?.srcObject) {
    videoEl.value.srcObject.getTracks().forEach(t => t.stop())
    videoEl.value.srcObject = null
  }
  videoStream.value = null
  scanning.value    = false
  flashOn.value     = false
}

// ── Đóng modal ───────────────────────────────────────────────
async function closeModal() {
  await stopScanner()
  cameras.value    = []
  selectedCam.value = null
  error.value      = ''
  emit('update:modelValue', false)
}

// ── Watch prop để tự động start/stop ─────────────────────────
watch(() => props.modelValue, async (val) => {
  if (val) {
    await startScanner()
  } else {
    await stopScanner()
  }
}, { immediate: true })

onUnmounted(() => stopScanner())
</script>

<template>
  <!-- Overlay backdrop -->
  <Teleport to="body">
    <Transition name="scanner-fade">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        @click.self="closeModal"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" @click="closeModal" />

        <!-- Modal card -->
        <div class="relative z-10 w-full sm:max-w-md bg-gray-900 sm:rounded-2xl overflow-hidden shadow-2xl">

          <!-- Header -->
          <div class="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <div class="flex items-center gap-2 text-white">
              <Camera :size="18" class="text-brand-400" />
              <span class="font-semibold text-sm">Quét mã vận đơn</span>
            </div>
            <button
              @click="closeModal"
              class="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X :size="18" />
            </button>
          </div>

          <!-- Camera viewport -->
          <div class="relative bg-black" style="aspect-ratio: 4/3;">
            <!-- Video element -->
            <video
              ref="videoEl"
              class="w-full h-full object-cover"
              autoplay
              muted
              playsinline
            />

            <!-- Scan frame overlay -->
            <div v-if="scanning && !error" class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <!-- Dimmed corners -->
              <div class="absolute inset-0 bg-black/40" />

              <!-- Scan box -->
              <div class="relative w-56 h-32 sm:w-64 sm:h-40">
                <!-- Animated scan line -->
                <div class="absolute inset-0 overflow-hidden rounded-sm">
                  <div class="scan-line absolute left-0 right-0 h-0.5 bg-brand-400/90 shadow-[0_0_8px_2px_rgba(99,102,241,0.6)]" />
                </div>

                <!-- Corner brackets -->
                <div class="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-brand-400 rounded-tl-sm" />
                <div class="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-brand-400 rounded-tr-sm" />
                <div class="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-brand-400 rounded-bl-sm" />
                <div class="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-brand-400 rounded-br-sm" />
              </div>

              <!-- Hint text -->
              <p class="absolute bottom-4 left-0 right-0 text-center text-white/70 text-xs">
                Hướng camera vào mã vạch / QR
              </p>
            </div>

            <!-- Error state -->
            <div v-if="error" class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-900/95 p-6">
              <div class="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center">
                <ZapOff :size="24" class="text-red-400" />
              </div>
              <p class="text-center text-red-300 text-sm leading-relaxed">{{ error }}</p>
              <button
                @click="startScanner()"
                class="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
              >
                <RefreshCw :size="14" />
                Thử lại
              </button>
            </div>

            <!-- Loading state -->
            <div v-if="!scanning && !error" class="absolute inset-0 flex items-center justify-center bg-gray-900/80">
              <div class="w-8 h-8 border-2 border-brand-400/30 border-t-brand-400 rounded-full animate-spin" />
            </div>
          </div>

          <!-- Controls bar -->
          <div class="flex items-center justify-between px-4 py-3 bg-gray-800/80 gap-3">
            <!-- Camera selector -->
            <select
              v-if="cameras.length > 1"
              :value="selectedCam"
              @change="switchCamera($event.target.value)"
              class="flex-1 text-xs bg-gray-700 text-white border border-white/10 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option
                v-for="cam in cameras"
                :key="cam.deviceId"
                :value="cam.deviceId"
              >
                {{ cam.label || `Camera ${cam.deviceId.slice(0, 6)}` }}
              </option>
            </select>
            <span v-else class="flex-1 text-xs text-white/40 italic">
              {{ cameras[0]?.label || 'Camera mặc định' }}
            </span>

            <!-- Flash toggle -->
            <button
              @click="toggleFlash"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              :class="flashOn
                ? 'bg-yellow-400 text-gray-900'
                : 'bg-white/10 text-white/70 hover:bg-white/20'"
              title="Bật/tắt đèn flash"
            >
              <span>{{ flashOn ? '💡 Tắt' : '💡 Bật' }}</span>
            </button>
          </div>

          <!-- Tip -->
          <p class="px-4 py-2.5 text-center text-xs text-white/30 bg-gray-900">
            Nhấn ngoài vùng camera để đóng
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Scan line animation */
@keyframes scanLine {
  0%   { top: 0; }
  50%  { top: calc(100% - 2px); }
  100% { top: 0; }
}
.scan-line {
  animation: scanLine 2s ease-in-out infinite;
}

/* Modal fade */
.scanner-fade-enter-active,
.scanner-fade-leave-active {
  transition: opacity 0.25s ease;
}
.scanner-fade-enter-from,
.scanner-fade-leave-to {
  opacity: 0;
}
.scanner-fade-enter-active .relative.z-10 {
  transition: transform 0.25s ease;
}
.scanner-fade-enter-from .relative.z-10 {
  transform: translateY(20px);
}
</style>
