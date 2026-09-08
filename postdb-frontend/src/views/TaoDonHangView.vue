<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { donHangApi, danhMucApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import PrintDonHangDialog from '@/components/shared/PrintDonHangDialog.vue'
import { AlertCircle, CheckCircle, Printer, MapPin, Clock, User, Phone, Package, Info, FileText, Check } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const findingBuuCuc = ref(false)
const error = ref('')
const success = ref(false)
const showPrintDialog = ref(false)
const createdDonHang = ref(null)
const estimatedTime = ref('')

const form = reactive({
  ten_nguoi_nhan: '',
  sdt_nguoi_nhan: '',
  dia_chi_nhan: '',
  xa_nhan_id: '',
  dia_chi_gui: '',
  xa_gui_id: '',
  loai_hang_id: '',
  dich_vu_id: '',
  trong_luong_thuc: 0.5,
  cuoc_phi: 0,
  cod_tien_thu: 0,
  gia_tri_hang_hoa: 0,
  co_bao_hiem: false,
  co_vung_sau: false,
  co_ngoai_gio: false,
  phi_thu_ho: 0,
  phi_bao_hiem: 0,
  phi_vung_sau: 0,
  phi_giao_ngoai_gio: 0,
  tong_cuoc_phi: 0,
  ghi_chu: '',
  buu_cuc_dich_id: '',
  buu_cuc_gui_id: '',
})

const xaPhuongList = ref([])
const tinhThanhList = ref([])
const xaPhuongGuiList = ref([])
const loaiHangList = ref([])
const dichVuList = ref([])
const buuCucList = ref([])

const selectedTinh = ref('')
const selectedTinhGui = ref('')
const findingBuuCucGui = ref(false)

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const senderBuuCucId = computed(() => {
  if (auth.user?.buu_cuc_id) return auth.user.buu_cuc_id; 
  
  if (form.buu_cuc_gui_id) return form.buu_cuc_gui_id; 

  if (auth.user?.kh_lat && auth.user?.kh_lng && buuCucList.value.length > 0) {
    let minD = Infinity;
    let closestId = null;
    buuCucList.value.forEach(bc => {
      const d = getDistanceFromLatLonInKm(auth.user.kh_lat, auth.user.kh_lng, bc.lat, bc.lng);
      if (d < minD) {
        minD = d;
        closestId = bc.buu_cuc_id;
      }
    });
    return closestId;
  }
  return buuCucList.value.length > 0 ? buuCucList.value[0].buu_cuc_id : null; 
});

watch([() => form.buu_cuc_dich_id, () => form.trong_luong_thuc, () => form.dich_vu_id, () => form.loai_hang_id, () => form.cod_tien_thu, () => form.gia_tri_hang_hoa, () => form.co_bao_hiem, () => form.co_vung_sau, () => form.co_ngoai_gio, senderBuuCucId], ([newBuuCucDichId, weight, dichVuId, loaiHangId, codTienThu, giaTriHangHoa, isBaoHiem, isVungSau, isNgoaiGio, newSenderBuuCucId]) => {
  if (newBuuCucDichId && newSenderBuuCucId) {
    const senderBc = buuCucList.value.find(b => b.buu_cuc_id === newSenderBuuCucId);
    const receiverBc = buuCucList.value.find(b => b.buu_cuc_id === newBuuCucDichId);
    
    if (senderBc && receiverBc) {
      const distanceKm = getDistanceFromLatLonInKm(senderBc.lat, senderBc.lng, receiverBc.lat, receiverBc.lng);
      
      const dichVu = dichVuList.value.find(dv => dv.dich_vu_id === dichVuId);
      const dichVuCode = dichVu ? dichVu.ma_dich_vu : 'TC';

      const loaiHang = loaiHangList.value.find(lh => lh.loai_hang_id === form.loai_hang_id);
      const loaiHangName = loaiHang ? loaiHang.ten_loai : 'Hàng thường';

      let region = 'LienMien';
      if (distanceKm < 50) region = 'NoiTinh';
      else if (distanceKm < 300) region = 'NoiMien';

      let basePrice = 0;
      let surcharge = 0;

      if (loaiHangName === 'Tài liệu') {
        if (weight <= 0.5) {
          if (dichVuCode === 'HT') basePrice = 60000;
          else if (region === 'NoiTinh') basePrice = 15000;
          else if (region === 'NoiMien') basePrice = 25000;
          else basePrice = 35000;
        } else {
          if (dichVuCode === 'HT') basePrice = 80000;
          else if (region === 'NoiTinh') basePrice = 20000;
          else if (region === 'NoiMien') basePrice = 30000;
          else basePrice = 45000;
        }
      } else if (loaiHangName === 'Dễ vỡ' || loaiHangName === 'Hàng dễ vỡ') {
        surcharge = 15000;
        if (weight <= 0.5) {
          if (dichVuCode === 'HT') basePrice = 120000;
          else if (region === 'NoiTinh') basePrice = 35000;
          else if (region === 'NoiMien') basePrice = 50000;
          else basePrice = 70000;
        } else {
          if (dichVuCode === 'HT') basePrice = 150000;
          else if (region === 'NoiTinh') basePrice = 45000;
          else if (region === 'NoiMien') basePrice = 65000;
          else basePrice = 90000;
        }
      } else if (loaiHangName === 'Điện tử') {
        surcharge = 30000;
        if (weight <= 0.5) {
          if (dichVuCode === 'HT') basePrice = 180000;
          else if (region === 'NoiTinh') basePrice = 50000;
          else if (region === 'NoiMien') basePrice = 70000;
          else basePrice = 100000;
        } else {
          if (dichVuCode === 'HT') basePrice = 220000;
          else if (region === 'NoiTinh') basePrice = 65000;
          else if (region === 'NoiMien') basePrice = 90000;
          else basePrice = 130000;
        }
      } else if (loaiHangName === 'Đông lạnh') {
        surcharge = 50000;
        if (weight <= 0.5) {
          if (dichVuCode === 'HT') basePrice = 200000;
          else if (region === 'NoiTinh') basePrice = 60000;
          else if (region === 'NoiMien') basePrice = 85000;
          else basePrice = 120000;
        } else {
          if (dichVuCode === 'HT') basePrice = 250000;
          else if (region === 'NoiTinh') basePrice = 80000;
          else if (region === 'NoiMien') basePrice = 110000;
          else basePrice = 150000;
        }
      } else if (loaiHangName === 'Cồng kềnh' || loaiHangName === 'Hàng cồng kềnh') {
        surcharge = 30000 * Math.ceil(weight);
        if (dichVuCode === 'HT') basePrice = 400000;
        else if (region === 'NoiTinh') basePrice = 120000;
        else if (region === 'NoiMien') basePrice = 180000;
        else basePrice = 250000;
      } else {
        if (weight <= 0.5) {
          if (dichVuCode === 'HT') basePrice = 70000;
          else if (region === 'NoiTinh') basePrice = 20000;
          else if (region === 'NoiMien') basePrice = 30000;
          else basePrice = 45000;
        } else if (weight <= 1) {
          if (dichVuCode === 'HT') basePrice = 90000;
          else if (region === 'NoiTinh') basePrice = 25000;
          else if (region === 'NoiMien') basePrice = 35000;
          else basePrice = 55000;
        } else {
          surcharge = 7000 * Math.ceil(weight - 1); 
          if (dichVuCode === 'HT') basePrice = 140000;
          else if (region === 'NoiTinh') basePrice = 40000;
          else if (region === 'NoiMien') basePrice = 55000;
          else basePrice = 80000;
        }
      }
      
      form.cuoc_phi = basePrice + surcharge;

      form.phi_thu_ho = codTienThu > 0 ? codTienThu * 0.01 : 0;
      form.phi_bao_hiem = isBaoHiem && giaTriHangHoa > 0 ? giaTriHangHoa * 0.005 : 0;
      form.phi_vung_sau = isVungSau ? 20000 : 0;
      form.phi_giao_ngoai_gio = isNgoaiGio ? 15000 : 0;

      form.tong_cuoc_phi = form.cuoc_phi + form.phi_thu_ho + form.phi_bao_hiem + form.phi_vung_sau + form.phi_giao_ngoai_gio;

      if (dichVuCode === 'HT') {
         estimatedTime.value = 'Giao trong ngày (Hỏa tốc)';
      } else {
        let days = 0;
        if (distanceKm < 50) {
          days = dichVuCode === 'NH' ? 0.5 : (dichVuCode === 'TK' ? 2 : 1);
        } else if (distanceKm < 300) {
          days = dichVuCode === 'NH' ? 1 : (dichVuCode === 'TK' ? 3 : 2);
        } else if (distanceKm < 1000) {
          days = dichVuCode === 'NH' ? 2 : (dichVuCode === 'TK' ? 5 : 3);
        } else {
          days = dichVuCode === 'NH' ? 3 : (dichVuCode === 'TK' ? 7 : 5);
        }

        if (loaiHangName === 'Cồng kềnh' || loaiHangName === 'Hàng cồng kềnh') {
          days += 2;
        } else if (loaiHangName === 'Hàng thường' || loaiHangName === 'Điện tử' || loaiHangName === 'Dễ vỡ' || loaiHangName === 'Hàng dễ vỡ') {
          if (weight > 1) days += 1;
        }

        if (days <= 0.5) estimatedTime.value = 'Trong ngày - 1 ngày';
        else if (days === 1) estimatedTime.value = '1 - 2 ngày';
        else estimatedTime.value = `${days} - ${days + 2} ngày`;
      }
    }
  } else {
    form.cuoc_phi = 0;
    form.phi_thu_ho = 0;
    form.phi_bao_hiem = 0;
    form.phi_vung_sau = 0;
    form.phi_giao_ngoai_gio = 0;
    form.tong_cuoc_phi = 0;
    estimatedTime.value = '';
  }
})

const selectedBuuCucName = computed(() => {
  if (findingBuuCuc.value) return 'Đang tìm bưu cục đích tự động...'
  if (!form.buu_cuc_dich_id) return 'Nhập địa chỉ người nhận để tự động quét'
  const bc = buuCucList.value.find(b => b.buu_cuc_id === form.buu_cuc_dich_id)
  return bc ? `${bc.ten_buu_cuc} (${bc.xa_id ? bc.ten_xa : 'Hệ thống'})` : ''
})

const selectedBuuCucGuiName = computed(() => {
  if (findingBuuCucGui.value) return 'Đang tìm bưu cục gửi tự động...'
  if (!form.buu_cuc_gui_id) return 'Nhập địa chỉ gửi để tự động quét'
  const bc = buuCucList.value.find(b => b.buu_cuc_id === form.buu_cuc_gui_id)
  return bc ? `${bc.ten_buu_cuc} (${bc.xa_id ? bc.ten_xa : 'Hệ thống'})` : ''
})

let debounceTimer = null
watch([() => form.dia_chi_nhan, () => form.xa_nhan_id, selectedTinh], () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    if (form.dia_chi_nhan || selectedTinh.value) {
      autoSelectBuuCuc()
    } else {
      form.buu_cuc_dich_id = ''
    }
  }, 1000)
}, { deep: true })

let debounceTimerGui = null
watch([() => form.dia_chi_gui, () => form.xa_gui_id, selectedTinhGui], () => {
  if (debounceTimerGui) clearTimeout(debounceTimerGui)
  debounceTimerGui = setTimeout(() => {
    if (form.dia_chi_gui || selectedTinhGui.value) {
      autoSelectBuuCucGui()
    } else {
      form.buu_cuc_gui_id = ''
    }
  }, 1000)
}, { deep: true })

function validateForm() {
  if (!form.ten_nguoi_nhan) return 'Vui lòng nhập tên người nhận'
  if (!form.sdt_nguoi_nhan) return 'Vui lòng nhập số điện thoại người nhận'
  if (!/^0[0-9]{9}$/.test(form.sdt_nguoi_nhan)) return 'Số điện thoại người nhận không hợp lệ'
  if (!form.dia_chi_nhan) return 'Vui lòng nhập địa chỉ nhận'
  if (!form.xa_nhan_id) return 'Vui lòng chọn xã/phường nhận'
  
  if (!form.dia_chi_gui) return 'Vui lòng nhập địa chỉ gửi'
  if (!form.xa_gui_id) return 'Vui lòng chọn xã/phường gửi'

  if (!form.loai_hang_id) return 'Vui lòng chọn loại hàng'
  if (form.trong_luong_thuc > 10) {
    const loaiHang = loaiHangList.value.find(lh => lh.loai_hang_id === form.loai_hang_id)
    if (loaiHang && loaiHang.ten_loai !== 'Cồng kềnh' && loaiHang.ten_loai !== 'Hàng cồng kềnh') {
      return 'Hàng có trọng lượng trên 10kg phải được tính vào loại Hàng cồng kềnh'
    }
  }
  if (!form.dich_vu_id) return 'Vui lòng chọn dịch vụ'
  
  const dichVu = dichVuList.value.find(dv => dv.dich_vu_id === form.dich_vu_id)
  if (dichVu && (dichVu.ma_dich_vu === 'HT' || dichVu.ten_dich_vu.toLowerCase().includes('hỏa tốc'))) {
    if (selectedTinh.value !== selectedTinhGui.value) {
      return 'Dịch vụ Hỏa tốc chỉ áp dụng cho đơn hàng giao nội tỉnh'
    }
  }

  if (!form.buu_cuc_dich_id) return 'Vui lòng nhập đầy đủ địa chỉ nhận để hệ thống tự động tìm bưu cục đích'
  if (!form.buu_cuc_gui_id) return 'Vui lòng nhập đầy đủ địa chỉ gửi để hệ thống tự động tìm bưu cục gửi'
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
    console.error('Error fetching xã/phường nhận:', e)
  }
}

async function onTinhGuiChange() {
  if (!selectedTinhGui.value) {
    xaPhuongGuiList.value = []
    form.xa_gui_id = ''
    return
  }

  try {
    const { data } = await danhMucApi.xaPhuong(selectedTinhGui.value)
    xaPhuongGuiList.value = data.data || []
    form.xa_gui_id = ''
  } catch (e) {
    console.error('Error fetching xã/phường gửi:', e)
  }
}

async function autoSelectBuuCuc() {
  if (!form.dia_chi_nhan && !selectedTinh.value) {
    return
  }

  findingBuuCuc.value = true
  
  try {
    let fullAddress = form.dia_chi_nhan
    if (selectedTinh.value) {
      const tinh = tinhThanhList.value.find(t => t.ma_tinh === selectedTinh.value)
      if (tinh) {
        let xaStr = ''
        if (form.xa_nhan_id) {
          const xa = xaPhuongList.value.find(x => x.xa_id === form.xa_nhan_id)
          if (xa) xaStr = xa.ten_xa + ', '
        }
        fullAddress = `${form.dia_chi_nhan ? form.dia_chi_nhan + ', ' : ''}${xaStr}${tinh.ten_tinh}`
      }
    }

    const { data } = await danhMucApi.buuCucGanNhat({ dia_chi: fullAddress })
    if (data.success && data.data && data.data.buuCuc) {
      form.buu_cuc_dich_id = data.data.buuCuc.buu_cuc_id
    }
  } catch (e) {
    console.error('Lỗi tìm bưu cục nhận:', e)
  } finally {
    findingBuuCuc.value = false
  }
}

async function autoSelectBuuCucGui() {
  if (!form.dia_chi_gui && !selectedTinhGui.value) {
    return
  }

  findingBuuCucGui.value = true
  
  try {
    let fullAddress = form.dia_chi_gui
    if (selectedTinhGui.value) {
      const tinh = tinhThanhList.value.find(t => t.ma_tinh === selectedTinhGui.value)
      if (tinh) {
        let xaStr = ''
        if (form.xa_gui_id) {
          const xa = xaPhuongGuiList.value.find(x => x.xa_id === form.xa_gui_id)
          if (xa) xaStr = xa.ten_xa + ', '
        }
        fullAddress = `${form.dia_chi_gui ? form.dia_chi_gui + ', ' : ''}${xaStr}${tinh.ten_tinh}`
      }
    }

    const { data } = await danhMucApi.buuCucGanNhat({ dia_chi: fullAddress })
    if (data.success && data.data && data.data.buuCuc) {
      form.buu_cuc_gui_id = data.data.buuCuc.buu_cuc_id
    }
  } catch (e) {
    console.error('Lỗi tìm bưu cục gửi:', e)
  } finally {
    findingBuuCucGui.value = false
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
      dia_chi_gui: form.dia_chi_gui,
      xa_gui_id: parseInt(form.xa_gui_id),
      loai_hang_id: parseInt(form.loai_hang_id),
      dich_vu_id: parseInt(form.dich_vu_id),
      trong_luong_thuc: parseFloat(form.trong_luong_thuc),
      cuoc_phi: parseInt(form.cuoc_phi) || 0,
      cod_tien_thu: parseInt(form.cod_tien_thu) || 0,
      gia_tri_hang_hoa: parseInt(form.gia_tri_hang_hoa) || 0,
      co_bao_hiem: form.co_bao_hiem,
      co_vung_sau: form.co_vung_sau,
      co_ngoai_gio: form.co_ngoai_gio,
      phi_thu_ho: parseInt(form.phi_thu_ho) || 0,
      phi_bao_hiem: parseInt(form.phi_bao_hiem) || 0,
      phi_vung_sau: parseInt(form.phi_vung_sau) || 0,
      phi_giao_ngoai_gio: parseInt(form.phi_giao_ngoai_gio) || 0,
      tong_cuoc_phi: parseInt(form.tong_cuoc_phi) || 0,
      ghi_chu: form.ghi_chu,
      buu_cuc_dich_id: parseInt(form.buu_cuc_dich_id),
      buu_cuc_gui_id: parseInt(form.buu_cuc_gui_id),
    })

    success.value = true
    error.value = ''
    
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

    if (auth.user?.dia_chi_kh) {
      form.dia_chi_gui = auth.user.dia_chi_kh;
    }
  } catch (e) {
    console.error('Error fetching data:', e)
    error.value = 'Lỗi tải dữ liệu'
  }
})
</script>

<template>
  <div class="animate-fade-in space-y-6">
    <div class="page-header">
      <div>
        <h1 class="page-title">Tạo đơn gửi mới</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1 font-semibold">Tạo vận đơn và tính cước phí tự động dựa trên vị trí</p>
      </div>
    </div>

    <!-- Error Alert -->
    <Transition name="fade">
      <div v-if="error" class="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-100 text-rose-600 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20 text-sm font-semibold shadow-sm">
        <AlertCircle :size="18" class="shrink-0" />
        {{ error }}
      </div>
    </Transition>

    <!-- Success Alert -->
    <Transition name="fade">
      <div v-if="success" class="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-semibold shadow-sm">
        <div class="flex items-center gap-2.5">
          <CheckCircle :size="18" class="shrink-0" />
          Tạo vận đơn thành công! Đang chuyển trang...
        </div>
        <button
          v-if="createdDonHang"
          @click="showPrintDialog = true"
          class="btn-primary !py-1.5 !px-3.5 gap-1.5 shadow-sm text-xs font-bold font-display"
        >
          <Printer :size="14" />
          In nhãn dán
        </button>
      </div>
    </Transition>

    <form @submit.prevent="handleSubmit">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        <!-- Left Side: Input Form Cards -->
        <div class="lg:col-span-2 space-y-6">

          <!-- 1. Sender Section -->
          <div class="card p-6 space-y-4">
            <h2 class="text-base font-extrabold text-zinc-800 dark:text-zinc-100 border-b border-zinc-100 dark:border-outline-variant/20 pb-2.5 flex items-center gap-1.5">
              📦 Địa điểm gửi hàng
            </h2>
            
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Địa chỉ lấy hàng *</label>
                <div class="relative">
                  <MapPin :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    v-model="form.dia_chi_gui"
                    class="input-base !pl-11"
                    placeholder="Số nhà, ngõ/ngách, tên đường..."
                    :disabled="loading"
                  />
                </div>
              </div>
              
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Tỉnh/Thành phố *</label>
                  <select
                    v-model="selectedTinhGui"
                    @change="onTinhGuiChange"
                    class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                    :disabled="loading"
                  >
                    <option value="">-- Chọn tỉnh/thành phố --</option>
                    <option v-for="tinh in tinhThanhList" :key="tinh.tinh_id" :value="tinh.ma_tinh">
                      {{ tinh.ten_tinh }}
                    </option>
                  </select>
                </div>
                
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Xã/Phường *</label>
                  <select
                    v-model="form.xa_gui_id"
                    class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                    :disabled="loading || !selectedTinhGui"
                  >
                    <option value="">-- Chọn xã/phường --</option>
                    <option v-for="xa in xaPhuongGuiList" :key="xa.xa_id" :value="xa.xa_id">
                      {{ xa.ten_xa }}
                    </option>
                  </select>
                </div>
              </div>

              <!-- Nearest Post Office (Auto) -->
              <div class="bg-zinc-50 dark:bg-surface-container-low/50 p-4 rounded-xl border border-zinc-200/50 dark:border-outline-variant/20">
                <label class="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                  🏢 Bưu cục gửi (Hệ thống tự nhận diện)
                </label>
                <div class="relative mt-1.5">
                  <input
                    :value="selectedBuuCucGuiName"
                    class="input-base bg-white/80 dark:bg-surface-container-high/40 text-zinc-700 dark:text-zinc-200 font-bold border border-zinc-200 dark:border-outline-variant/20 cursor-not-allowed select-none !py-2 text-xs"
                    readonly
                    disabled
                  />
                  <div v-if="findingBuuCucGui" class="absolute right-3 top-1/2 -translate-y-1/2">
                    <span class="w-3.5 h-3.5 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin block"></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. Receiver Section -->
          <div class="card p-6 space-y-4">
            <h2 class="text-base font-extrabold text-zinc-800 dark:text-zinc-100 border-b border-zinc-100 dark:border-outline-variant/20 pb-2.5 flex items-center gap-1.5">
              👤 Thông tin người nhận
            </h2>
            
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Tên người nhận *</label>
                <div class="relative">
                  <User :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    v-model="form.ten_nguoi_nhan"
                    class="input-base !pl-11"
                    placeholder="Họ tên người nhận"
                    :disabled="loading"
                  />
                </div>
              </div>
              
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Số điện thoại *</label>
                <div class="relative">
                  <Phone :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    v-model="form.sdt_nguoi_nhan"
                    class="input-base !pl-11"
                    placeholder="VD: 0912345678"
                    type="tel"
                    :disabled="loading"
                  />
                </div>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Địa chỉ nhận hàng *</label>
                <div class="relative">
                  <MapPin :size="15" class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    v-model="form.dia_chi_nhan"
                    class="input-base !pl-11"
                    placeholder="Số nhà, tên ngõ, tên đường..."
                    :disabled="loading"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Tỉnh/Thành phố *</label>
                <select
                  v-model="selectedTinh"
                  @change="onTinhChange"
                  class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                  :disabled="loading"
                >
                  <option value="">-- Chọn tỉnh/thành phố --</option>
                  <option v-for="tinh in tinhThanhList" :key="tinh.tinh_id" :value="tinh.ma_tinh">
                    {{ tinh.ten_tinh }}
                  </option>
                </select>
              </div>
              
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Xã/Phường *</label>
                <select
                  v-model="form.xa_nhan_id"
                  class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                  :disabled="loading || !selectedTinh"
                >
                  <option value="">-- Chọn xã/phường --</option>
                  <option v-for="xa in xaPhuongList" :key="xa.xa_id" :value="xa.xa_id">
                    {{ xa.ten_xa }}
                  </option>
                </select>
              </div>

              <!-- Destination Post Office (Auto) -->
              <div class="sm:col-span-2 bg-zinc-50 dark:bg-surface-container-low/50 p-4 rounded-xl border border-zinc-200/50 dark:border-outline-variant/20">
                <label class="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                  🏢 Bưu cục đích (Hệ thống tự nhận diện)
                </label>
                <div class="relative mt-1.5">
                  <input
                    :value="selectedBuuCucName"
                    class="input-base bg-white/80 dark:bg-surface-container-high/40 text-zinc-700 dark:text-zinc-200 font-bold border border-zinc-200 dark:border-outline-variant/20 cursor-not-allowed select-none !py-2 text-xs"
                    readonly
                    disabled
                  />
                  <div v-if="findingBuuCuc" class="absolute right-3 top-1/2 -translate-y-1/2">
                    <span class="w-3.5 h-3.5 border-2 border-brand-300 border-t-brand-600 rounded-full animate-spin block"></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. Goods Details Section -->
          <div class="card p-6 space-y-4">
            <h2 class="text-base font-extrabold text-zinc-800 dark:text-zinc-100 border-b border-zinc-100 dark:border-outline-variant/20 pb-2.5 flex items-center gap-1.5">
              📦 Thuộc tính bưu gửi
            </h2>
            
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Phân loại hàng hóa *</label>
                <select
                  v-model="form.loai_hang_id"
                  class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                  :disabled="loading"
                >
                  <option value="">-- Chọn loại hàng --</option>
                  <option v-for="loai in loaiHangList" :key="loai.loai_hang_id" :value="loai.loai_hang_id">
                    {{ loai.icon_emoji }} {{ loai.ten_loai }}
                  </option>
                </select>
                <p v-if="form.trong_luong_thuc > 10 && form.loai_hang_id && loaiHangList.find(lh => lh.loai_hang_id === form.loai_hang_id)?.ten_loai !== 'Cồng kềnh' && loaiHangList.find(lh => lh.loai_hang_id === form.loai_hang_id)?.ten_loai !== 'Hàng cồng kềnh'" class="text-[10px] text-red-500 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle :size="12" /> Trọng lượng >10kg bắt buộc chọn Hàng cồng kềnh
                </p>
              </div>
              
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Gói dịch vụ giao *</label>
                <select
                  v-model="form.dich_vu_id"
                  class="input-base cursor-pointer bg-white/60 dark:bg-surface-container-low/50"
                  :disabled="loading"
                >
                  <option value="">-- Chọn dịch vụ giao --</option>
                  <option v-for="dv in dichVuList" :key="dv.dich_vu_id" :value="dv.dich_vu_id">
                    🚀 {{ dv.ten_dich_vu }}
                  </option>
                </select>
              </div>
              
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Trọng lượng bưu gửi (kg) *</label>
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
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Khai giá trị hàng hóa (₫)</label>
                <input
                  v-model.number="form.gia_tri_hang_hoa"
                  class="input-base"
                  type="number"
                  min="0"
                  placeholder="0"
                  :disabled="loading"
                />
              </div>
              
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">Ghi chú vận chuyển</label>
                <textarea
                  v-model="form.ghi_chu"
                  class="input-base"
                  placeholder="Yêu cầu cho shipper, chỉ dẫn đặc biệt khi giao phát..."
                  rows="3"
                  :disabled="loading"
                />
              </div>
            </div>
          </div>

        </div>
        
        <!-- Right Side: Invoice Pricing details & Actions -->
        <div class="space-y-6 lg:sticky lg:top-6">
          
          <!-- Sticky Invoice Card -->
          <div class="card p-6 space-y-5">
            <h2 class="text-base font-extrabold text-zinc-800 dark:text-zinc-100 border-b border-zinc-100 dark:border-outline-variant/20 pb-2.5 flex items-center gap-1.5">
              🎫 Phí & Dịch vụ gia tăng
            </h2>
            
            <!-- COD field -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Tiền thu hộ COD (₫)</label>
              <input
                v-model.number="form.cod_tien_thu"
                class="input-base text-sm font-semibold"
                type="number"
                min="0"
                placeholder="0"
                :disabled="loading"
              />
            </div>
            
            <!-- Checklist checkboxes -->
            <div class="space-y-3 p-4 bg-zinc-50 dark:bg-surface-container-low/50 rounded-2xl border border-zinc-200/50 dark:border-outline-variant/20">
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="form.co_bao_hiem" class="rounded text-brand-600 focus:ring-brand-500 w-4.5 h-4.5 border-zinc-300 dark:border-outline-variant/30" />
                <span class="text-xs font-bold text-zinc-700 dark:text-zinc-200">Mua bảo hiểm hàng hóa</span>
              </label>
              
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="form.co_vung_sau" class="rounded text-brand-600 focus:ring-brand-500 w-4.5 h-4.5 border-zinc-300 dark:border-outline-variant/30" />
                <span class="text-xs font-bold text-zinc-700 dark:text-zinc-200">Giao vùng sâu/vùng xa</span>
              </label>
              
              <label class="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" v-model="form.co_ngoai_gio" class="rounded text-brand-600 focus:ring-brand-500 w-4.5 h-4.5 border-zinc-300 dark:border-outline-variant/30" />
                <span class="text-xs font-bold text-zinc-700 dark:text-zinc-200">Giao ngoài giờ hành chính</span>
              </label>
            </div>

            <!-- Detailed Surcharge breakdown -->
            <div class="space-y-2 text-xs border-t border-zinc-100 dark:border-outline-variant/20 pt-4">
              <div class="flex justify-between text-zinc-500 dark:text-zinc-400 font-semibold">
                <span>Cước vận chuyển cơ bản:</span>
                <span class="font-mono text-zinc-800 dark:text-zinc-300">{{ form.cuoc_phi.toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-zinc-500 dark:text-zinc-400 font-semibold" v-if="form.phi_thu_ho > 0">
                <span>Phụ phí thu hộ COD (1%):</span>
                <span class="font-mono text-zinc-800 dark:text-zinc-300">{{ form.phi_thu_ho.toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-zinc-500 dark:text-zinc-400 font-semibold" v-if="form.phi_bao_hiem > 0">
                <span>Phụ phí bảo hiểm (0.5%):</span>
                <span class="font-mono text-zinc-800 dark:text-zinc-300">{{ form.phi_bao_hiem.toLocaleString('vi-VN') }} ₫</span>
              </div>
              
              <div class="flex justify-between text-zinc-500 dark:text-zinc-400 font-semibold" v-if="form.phi_vung_sau > 0">
                <span>Phụ phí vùng sâu/vùng xa:</span>
                <span class="font-mono text-zinc-800 dark:text-zinc-300">{{ form.phi_vung_sau.toLocaleString('vi-VN') }} ₫</span>
              </div>

              <div class="flex justify-between text-zinc-500 dark:text-zinc-400 font-semibold" v-if="form.phi_giao_ngoai_gio > 0">
                <span>Phụ phí giao ngoài giờ:</span>
                <span class="font-mono text-zinc-800 dark:text-zinc-300">{{ form.phi_giao_ngoai_gio.toLocaleString('vi-VN') }} ₫</span>
              </div>

              <div class="flex justify-between items-center text-brand-700 dark:text-indigo-400 font-extrabold text-sm border-t border-zinc-200 dark:border-outline-variant/20 pt-3 mt-2">
                <span>TỔNG CƯỚC DỰ TÍNH:</span>
                <span class="text-base font-mono bg-brand-50 dark:bg-indigo-500/10 border border-brand-100 dark:border-indigo-500/25 px-3 py-0.5 rounded-lg">
                  {{ form.tong_cuoc_phi.toLocaleString('vi-VN') }} ₫
                </span>
              </div>
            </div>

            <!-- Estimated Delivery Time Info -->
            <div class="bg-indigo-50/50 dark:bg-indigo-500/5 p-4 rounded-xl border border-indigo-100/50 dark:border-indigo-500/15 space-y-1">
              <p class="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                <Clock :size="12" /> Thời gian giao hàng dự kiến
              </p>
              <p class="text-xs font-bold text-indigo-700 dark:text-indigo-300 leading-relaxed mt-1">
                <span v-if="!estimatedTime" class="text-zinc-400 dark:text-zinc-500 font-normal">Vui lòng nhập địa chỉ & chọn dịch vụ</span>
                <span v-else>{{ estimatedTime }}</span>
              </p>
            </div>
          </div>
          
          <!-- CTA Action Buttons -->
          <div class="flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="submit"
              :disabled="loading"
              class="btn-primary w-full !py-3.5 text-xs font-bold flex items-center justify-center gap-2"
            >
              <span v-if="loading" class="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {{ loading ? 'Đang tạo bưu gửi...' : 'Tạo vận đơn' }}
            </button>
            
            <button
              type="button"
              @click="router.back()"
              :disabled="loading"
              class="btn-secondary w-full !py-3 text-xs font-bold flex items-center justify-center"
            >
              Hủy bỏ & Quay về
            </button>
          </div>

        </div>
      </div>
    </form>

    <!-- Print Dialog Component -->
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

