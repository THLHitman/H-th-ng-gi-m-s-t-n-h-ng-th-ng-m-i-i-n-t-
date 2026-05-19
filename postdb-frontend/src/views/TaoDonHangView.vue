<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { donHangApi, danhMucApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import PrintDonHangDialog from '@/components/shared/PrintDonHangDialog.vue'
import { AlertCircle, CheckCircle, Printer } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const error = ref('')
const success = ref(false)
const showPrintDialog = ref(false)
const createdDonHang = ref(null)

const form = reactive({
  ten_nguoi_nhan: '',
  sdt_nguoi_nhan: '',
  dia_chi_nhan: '',
  xa_nhan_id: '',
  loai_hang_id: '',
  dich_vu_id: '',
  trong_luong_thuc: 0.5,
  cuoc_phi: 0,
  cod_tien_thu: 0,
  ghi_chu: '',
  buu_cuc_dich_id: '',
})

const xaPhuongList = ref([])
const tinhThanhList = ref([])
const loaiHangList = ref([])
const dichVuList = ref([])
const buuCucList = ref([])

const selectedTinh = ref('')

function validateForm() {
  if (!form.ten_nguoi_nhan) return 'Vui lòng nhập tên người nhận'
  if (!form.sdt_nguoi_nhan) return 'Vui lòng nhập số điện thoại'
  if (!/^0[0-9]{9}$/.test(form.sdt_nguoi_nhan)) return 'Số điện thoại không hợp lệ'
  if (!form.dia_chi_nhan) return 'Vui lòng nhập địa chỉ'
  if (!form.xa_nhan_id) return 'Vui lòng chọn xã/phường'
  if (!form.loai_hang_id) return 'Vui lòng chọn loại hàng'
  if (!form.dich_vu_id) return 'Vui lòng chọn dịch vụ'
  if (!form.buu_cuc_dich_id) return 'Vui lòng chọn bưu cục đích'
  if (form.trong_luong_thuc <= 0) return 'Trọng lượng phải lớn hơn 0'
  return null
}

async function onTinhChange() {
  if (!selectedTinh.value) {
    xaPhuongList.value = []
    form.xa_nhan_id = ''
    return
  }

  try {
    const { data } = await danhMucApi.xaPhuong(selectedTinh.value)
    xaPhuongList.value = data.data || []
    form.xa_nhan_id = ''
  } catch (e) {
    console.error('Error fetching xã/phường:', e)
  }
}

async function handleSubmit() {
  error.value = ''
  success.value = false

  const validation = validateForm()
  if (validation) {
    error.value = validation
    return
  }

  loading.value = true
  try {
    const { data } = await donHangApi.createCustomer({
      ten_nguoi_nhan: form.ten_nguoi_nhan,
      sdt_nguoi_nhan: form.sdt_nguoi_nhan,
      dia_chi_nhan: form.dia_chi_nhan,
      xa_nhan_id: parseInt(form.xa_nhan_id),
      loai_hang_id: parseInt(form.loai_hang_id),
      dich_vu_id: parseInt(form.dich_vu_id),
      trong_luong_thuc: parseFloat(form.trong_luong_thuc),
      cuoc_phi: parseInt(form.cuoc_phi) || 0,
      cod_tien_thu: parseInt(form.cod_tien_thu) || 0,
      ghi_chu: form.ghi_chu,
      buu_cuc_dich_id: parseInt(form.buu_cuc_dich_id),
    })

    success.value = true
    error.value = ''
    
    // Lấy thông tin đơn vừa tạo để in
    try {
      const detailRes = await donHangApi.detail(data.data.ma_van_don)
      createdDonHang.value = detailRes.data.data
      showPrintDialog.value = true
    } catch (e) {
      console.error('Error fetching created shipment:', e)
    }

    setTimeout(() => {
      router.push('/don-hang')
    }, 2000)
  } catch (e) {
    error.value = e.response?.data?.message || 'Lỗi tạo đơn hàng'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const [tinhRes, loaiRes, dichRes, buuRes] = await Promise.all([
      danhMucApi.tinhThanh(),
      danhMucApi.loaiHang(),
      danhMucApi.dichVu(),
      danhMucApi.buuCuc({ limit: 100 }),
    ])
    tinhThanhList.value = tinhRes.data.data || []
    loaiHangList.value = loaiRes.data.data || []
    dichVuList.value = dichRes.data.data || []
    buuCucList.value = buuRes.data.data || []
  } catch (e) {
    console.error('Error fetching data:', e)
    error.value = 'Lỗi tải dữ liệu'
  }
})
</script>

<template>
  <div class="animate-fade-in">
    <div class="page-header">
      <div>
        <h1 class="page-title">Tạo đơn hàng</h1>
        <p class="text-sm text-slate-500 mt-0.5">Tạo một đơn hàng mới để gửi hàng</p>
      </div>
    </div>

    <!-- Error -->
    <Transition name="fade">
      <div v-if="error" class="card mb-4 border-l-4 border-red-500 p-4 bg-red-50">
        <div class="flex items-center gap-2">
          <AlertCircle :size="20" class="text-red-600" />
          <span class="text-red-700">{{ error }}</span>
        </div>
      </div>
    </Transition>

    <!-- Success -->
    <Transition name="fade">
      <div v-if="success" class="card mb-4 border-l-4 border-green-500 p-4 bg-green-50">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <CheckCircle :size="20" class="text-green-600" />
            <span class="text-green-700">Tạo đơn hàng thành công!</span>
          </div>
          <button
            v-if="createdDonHang"
            @click="showPrintDialog = true"
            class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition"
          >
            <Printer :size="16" />
            In đơn
          </button>
        </div>
      </div>
    </Transition>

    <!-- Form -->
    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- Thông tin người nhận -->
      <div class="card p-6">
        <h2 class="text-lg font-semibold text-slate-900 mb-4">Thông tin người nhận</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Tên người nhận *</label>
            <input
              v-model="form.ten_nguoi_nhan"
              class="input-base"
              placeholder="Nhập tên người nhận"
              :disabled="loading"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Số điện thoại *</label>
            <input
              v-model="form.sdt_nguoi_nhan"
              class="input-base"
              placeholder="0912345678"
              type="tel"
              :disabled="loading"
            />
          </div>

          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Địa chỉ *</label>
            <input
              v-model="form.dia_chi_nhan"
              class="input-base"
              placeholder="Nhập địa chỉ đầy đủ"
              :disabled="loading"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Tỉnh/Thành phố *</label>
            <select
              v-model="selectedTinh"
              @change="onTinhChange"
              class="input-base"
              :disabled="loading"
            >
              <option value="">-- Chọn tỉnh/thành phố --</option>
              <option v-for="tinh in tinhThanhList" :key="tinh.tinh_id" :value="tinh.ma_tinh">
                {{ tinh.ten_tinh }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Xã/Phường *</label>
            <select
              v-model="form.xa_nhan_id"
              class="input-base"
              :disabled="loading || !selectedTinh"
            >
              <option value="">-- Chọn xã/phường --</option>
              <option v-for="xa in xaPhuongList" :key="xa.xa_id" :value="xa.xa_id">
                {{ xa.ten_xa }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Thông tin hàng hóa -->
      <div class="card p-6">
        <h2 class="text-lg font-semibold text-slate-900 mb-4">Thông tin hàng hóa</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Loại hàng *</label>
            <select
              v-model="form.loai_hang_id"
              class="input-base"
              :disabled="loading"
            >
              <option value="">-- Chọn loại hàng --</option>
              <option v-for="loai in loaiHangList" :key="loai.loai_hang_id" :value="loai.loai_hang_id">
                {{ loai.icon_emoji }} {{ loai.ten_loai }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Dịch vụ vận chuyển *</label>
            <select
              v-model="form.dich_vu_id"
              class="input-base"
              :disabled="loading"
            >
              <option value="">-- Chọn dịch vụ --</option>
              <option v-for="dv in dichVuList" :key="dv.dich_vu_id" :value="dv.dich_vu_id">
                {{ dv.ten_dich_vu }} ({{ dv.thoi_gian_du_kien_h }}h)
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Trọng lượng (kg) *</label>
            <input
              v-model.number="form.trong_luong_thuc"
              class="input-base"
              type="number"
              step="0.1"
              min="0.1"
              :disabled="loading"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Bưu cục đích *</label>
            <select
              v-model="form.buu_cuc_dich_id"
              class="input-base"
              :disabled="loading"
            >
              <option value="">-- Chọn bưu cục --</option>
              <option v-for="bc in buuCucList" :key="bc.buu_cuc_id" :value="bc.buu_cuc_id">
                {{ bc.ten_buu_cuc }} ({{ bc.xa_id ? bc.ten_xa : 'Hệ thống' }})
              </option>
            </select>
          </div>
        </div>

        <div class="md:col-span-2 mt-4">
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Ghi chú</label>
          <textarea
            v-model="form.ghi_chu"
            class="input-base"
            placeholder="Nhập ghi chú (nếu có)"
            rows="3"
            :disabled="loading"
          />
        </div>
      </div>

      <!-- Thông tin phí -->
      <div class="card p-6">
        <h2 class="text-lg font-semibold text-slate-900 mb-4">Thông tin phí</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Cước phí (₫)</label>
            <input
              v-model.number="form.cuoc_phi"
              class="input-base"
              type="number"
              min="0"
              placeholder="0"
              :disabled="loading"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1.5">COD - Tiền thu hộ (₫)</label>
            <input
              v-model.number="form.cod_tien_thu"
              class="input-base"
              type="number"
              min="0"
              placeholder="0"
              :disabled="loading"
            />
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-3">
        <button
          type="submit"
          :disabled="loading"
          class="btn-primary flex-1"
        >
          <span v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {{ loading ? 'Đang tạo...' : 'Tạo đơn hàng' }}
        </button>
        <button
          type="button"
          @click="router.back()"
          :disabled="loading"
          class="btn-secondary flex-1"
        >
          Hủy
        </button>
      </div>
    </form>

    <!-- Print Dialog -->
    <PrintDonHangDialog
      v-if="showPrintDialog && createdDonHang"
      :don-hang="createdDonHang"
      @close="showPrintDialog = false"
    />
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
