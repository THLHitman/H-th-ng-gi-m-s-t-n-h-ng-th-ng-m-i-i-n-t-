<script setup>
import { computed } from 'vue'
import { X, Printer } from 'lucide-vue-next'

const props = defineProps({
  donHang: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close'])

function maskPhone(phone) {
  if (!phone || phone === '---') return '---'
  return phone.replace(/^(\d{3,4})\d{3}(\d{3})$/, '$1***$2')
}

function maskAddress(addr) {
  if (!addr || addr === '---') return '---'
  const parts = addr.split(',')
  if (parts.length > 0) {
    parts[0] = '***'
  }
  return parts.join(',')
}

function handlePrint() {
  const donHang = props.donHang

  const printHTML = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>In Đơn Hàng - ${donHang.ma_van_don}</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: Arial, sans-serif;
      background: white;
      color: #333;
      padding: 10mm;
      line-height: 1.4;
    }

    .label {
      width: 210mm;
      margin: 0 auto;
      background: white;
      border: 1px solid #000;
      display: flex;
      flex-direction: column;
      padding: 10mm;
    }

    .header {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 18px;
      font-weight: bold;
    }

    .barcode-section {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      text-align: center;
    }

    .barcode-section svg {
      max-width: 100%;
      height: auto;
    }

    .ma-van-don-section {
      border: 1px solid #000;
      padding: 12px 8px;
      margin-bottom: 5px;
      text-align: center;
      font-size: 14px;
      font-weight: bold;
    }

    .sender-section {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 12px;
    }

    .sender-section .label-text {
      font-weight: bold;
      margin-bottom: 4px;
    }

    .sender-section .value-text {
      margin-bottom: 8px;
      font-size: 11px;
      min-height: 20px;
    }

    .recipient-section {
      border: 1px solid #000;
      margin-bottom: 5px;
      display: grid;
      grid-template-columns: 1fr 150px;
    }

    .recipient-left {
      border-right: 1px solid #000;
      padding: 8px;
      font-size: 12px;
    }

    .recipient-right {
      padding: 8px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      font-size: 11px;
    }

    .recipient-left .label-text {
      font-weight: bold;
      margin-bottom: 4px;
      font-size: 11px;
    }

    .recipient-address {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 12px;
      min-height: 80px;
    }

    .goods-section {
      border: 1px solid #000;
      margin-bottom: 5px;
      padding: 8px;
    }

    .goods-title {
      font-weight: bold;
      font-size: 11px;
      text-transform: uppercase;
      margin-bottom: 6px;
      border-bottom: 1px solid #000;
      padding-bottom: 3px;
    }

    .goods-row {
      display: flex;
      margin-bottom: 4px;
      font-size: 11px;
    }

    .goods-label {
      font-weight: bold;
      width: 120px;
      flex-shrink: 0;
    }

    .goods-value { flex: 1; }

    .bottom-section {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 5px;
      height: 80px;
    }

    .bottom-box {
      border: 1px solid #000;
      padding: 8px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      font-size: 11px;
    }

    .bottom-box .label-text {
      font-size: 9px;
      font-weight: bold;
      margin-bottom: 4px;
    }

    .bottom-box .value-text {
      font-size: 14px;
      font-weight: bold;
    }

    @media print {
      body { margin: 0; padding: 0; }
      .label { border: none; padding: 0; }
    }
  <\/style>
<\/head>
<body>
  <div class="label">
    <div class="header">PostDB<\/div>

    <div class="barcode-section">
      <svg id="barcode"><\/svg>
    <\/div>

    <div class="ma-van-don-section">
      ${donHang.ma_van_don}
    <\/div>

    <div class="sender-section">
      <div class="label-text">Người gửi:<\/div>
      <div class="value-text">${donHang.ten_nguoi_gui || donHang.gui_ho_ten || '---'}<\/div>
      <div class="label-text">Số điện thoại:<\/div>
      <div class="value-text">${maskPhone(donHang.sdt_nguoi_gui || donHang.gui_sdt)}<\/div>
      <div class="label-text">Địa chỉ:<\/div>
      <div class="value-text" style="font-size:10px;">${maskAddress([donHang.dia_chi_gui, donHang.gui_phuong_xa, donHang.gui_quan_huyen, donHang.gui_tinh_thanh].filter(Boolean).join(', '))}<\/div>
    <\/div>

    <div class="recipient-section">
      <div class="recipient-left">
        <div class="label-text">Người nhận<\/div>
        <div class="value-text" style="font-size:13px; font-weight:bold; margin-bottom:8px;">${donHang.ten_nguoi_nhan}<\/div>
        <div class="label-text">Số điện thoại<\/div>
        <div class="value-text">${maskPhone(donHang.sdt_nguoi_nhan)}<\/div>
      <\/div>
    <\/div>

    <div class="recipient-address">
      ${maskAddress([donHang.dia_chi_nhan, donHang.xa_nhan_ten, donHang.ten_tinh].filter(Boolean).join(', '))}
    <\/div>

    <div class="goods-section">
      <div class="goods-title">Thông tin hàng hóa<\/div>
      <div class="goods-row">
        <div class="goods-label">Loại:<\/div>
        <div class="goods-value">${donHang.ten_loai || '---'}<\/div>
      <\/div>
      <div class="goods-row">
        <div class="goods-label">Dịch vụ:<\/div>
        <div class="goods-value">${donHang.ten_dich_vu || '---'}<\/div>
      <\/div>

      <div class="goods-row">
        <div class="goods-label">COD:<\/div>
        <div class="goods-value">${donHang.cod_tien_thu > 0 ? (donHang.cod_tien_thu || 0).toLocaleString('vi-VN') + '₫' : 'Không'}<\/div>
      <\/div>
      <div class="goods-row">
        <div class="goods-label">Cước phí:<\/div>
        <div class="goods-value">${(donHang.cuoc_phi || 0).toLocaleString('vi-VN')}₫<\/div>
      <\/div>
    <\/div>

    <div class="bottom-section">
      <div class="bottom-box">
        <div class="label-text">Trọng lượng<\/div>
        <div class="value-text">${donHang.trong_luong_thuc || 0}<\/div>
        <div style="font-size:9px;">KG<\/div>
      <\/div>
      <div class="bottom-box">
        <div class="label-text">COD<\/div>
        <div class="value-text">${donHang.cod_tien_thu > 0 ? 'CÓ' : 'KHÔNG'}<\/div>
      <\/div>
      <div class="bottom-box">
        <div class="label-text">Ngày tạo đơn<\/div>
        <div class="value-text" style="font-size:12px;">${new Date(donHang.thoi_gian_tao).toLocaleDateString('vi-VN')}<\/div>
      <\/div>
    <\/div>
  <\/div>

  <script>
    function initBarcode() {
      JsBarcode("#barcode", "${donHang.ma_van_don}", {
        format: "CODE128",
        width: 3,
        height: 100,
        displayValue: false,
        margin: 10
      });
      setTimeout(function() {
        window.print();
      }, 500);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBarcode);
    } else {
      initBarcode();
    }
  <\/script>
<\/body>
<\/html>
  `

  const printWindow = window.open('', '', 'height=800,width=1000')
  printWindow.document.write(printHTML)
  printWindow.document.close()
}

const donHangInfo = computed(() => props.donHang)
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" @click.self="emit('close')">
        <div class="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <!-- Header -->
          <div class="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
            <h2 class="text-xl font-bold text-slate-900">Xem trước in đơn hàng</h2>
            <div class="flex items-center gap-2">
              <button
                @click="handlePrint"
                class="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition"
              >
                <Printer :size="18" />
                In
              </button>
              <button
                @click="emit('close')"
                class="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-slate-100 transition"
              >
                <X :size="20" />
              </button>
            </div>
          </div>

          <!-- Preview Content -->
          <div class="p-4" style="background: white; font-family: Arial, sans-serif; max-height: calc(90vh - 200px); overflow-y: auto;">
            <div style="max-width: 600px; margin: 0 auto; border: 1px solid #000; padding: 10px;">
              <!-- Header -->
              <div style="border: 1px solid #000; padding: 8px; margin-bottom: 5px; font-size: 16px; font-weight: bold;">
                PostDB
              </div>

              <!-- Barcode placeholder -->
              <div style="border: 1px solid #000; padding: 8px; margin-bottom: 5px; text-align: center; height: 100px; display: flex; align-items: center; justify-content: center; background: #f9f9f9;">
                <div style="font-size: 12px; color: #999;">Mã vạch sẽ hiển thị khi in</div>
              </div>

              <!-- Mã vận đơn -->
              <div style="border: 1px solid #000; padding: 12px 8px; margin-bottom: 5px; text-align: center; font-size: 14px; font-weight: bold;">
                {{ donHangInfo.ma_van_don }}
              </div>

              <!-- Sender Info -->
              <div style="border: 1px solid #000; padding: 8px; margin-bottom: 5px; font-size: 12px;">
                <div style="font-weight: bold; margin-bottom: 4px;">Người gửi:</div>
                <div style="margin-bottom: 8px; font-size: 11px; min-height: 20px;">{{ donHangInfo.ten_nguoi_gui || donHangInfo.gui_ho_ten || '---' }}</div>
                <div style="font-weight: bold; margin-bottom: 4px;">Số điện thoại:</div>
                <div style="margin-bottom: 8px; font-size: 11px;">{{ maskPhone(donHangInfo.sdt_nguoi_gui || donHangInfo.gui_sdt) }}</div>
                <div style="font-weight: bold; margin-bottom: 4px;">Địa chỉ:</div>
                <div style="font-size: 10px;">{{ maskAddress([donHangInfo.dia_chi_gui, donHangInfo.gui_phuong_xa, donHangInfo.gui_quan_huyen, donHangInfo.gui_tinh_thanh].filter(Boolean).join(', ')) }}</div>
              </div>

              <!-- Recipient Info -->
              <div style="border: 1px solid #000; margin-bottom: 5px; padding: 8px; font-size: 12px;">
                <div style="font-weight: bold; margin-bottom: 4px; font-size: 11px;">Người nhận</div>
                <div style="margin-bottom: 8px; font-size: 13px; font-weight: bold;">{{ donHangInfo.ten_nguoi_nhan }}</div>
                <div style="font-weight: bold; margin-bottom: 4px; font-size: 11px;">Số điện thoại</div>
                <div style="font-size: 12px; font-weight: bold;">{{ maskPhone(donHangInfo.sdt_nguoi_nhan) }}</div>
              </div>

              <!-- Recipient Address -->
              <div style="border: 1px solid #000; padding: 8px; margin-bottom: 5px; font-size: 11px; min-height: 80px;">
                {{ maskAddress([donHangInfo.dia_chi_nhan, donHangInfo.xa_nhan_ten, donHangInfo.ten_tinh].filter(Boolean).join(', ')) }}
              </div>

              <!-- Goods Info -->
              <div style="border: 1px solid #000; margin-bottom: 5px; padding: 8px;">
                <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; margin-bottom: 6px; border-bottom: 1px solid #000; padding-bottom: 3px;">
                  Thông tin hàng hóa
                </div>
                <div style="display: flex; margin-bottom: 4px; font-size: 11px;">
                  <div style="font-weight: bold; width: 120px; flex-shrink: 0;">Loại:</div>
                  <div>{{ donHangInfo.ten_loai || '---' }}</div>
                </div>
                <div style="display: flex; margin-bottom: 4px; font-size: 11px;">
                  <div style="font-weight: bold; width: 120px; flex-shrink: 0;">Dịch vụ:</div>
                  <div>{{ donHangInfo.ten_dich_vu || '---' }}</div>
                </div>

                <div style="display: flex; margin-bottom: 4px; font-size: 11px;">
                  <div style="font-weight: bold; width: 120px; flex-shrink: 0;">COD:</div>
                  <div>{{ donHangInfo.cod_tien_thu > 0 ? (donHangInfo.cod_tien_thu || 0).toLocaleString('vi-VN') + '₫' : 'Không' }}</div>
                </div>
                <div style="display: flex; font-size: 11px;">
                  <div style="font-weight: bold; width: 120px; flex-shrink: 0;">Cước phí:</div>
                  <div>{{ (donHangInfo.cuoc_phi || 0).toLocaleString('vi-VN') }}₫</div>
                </div>
              </div>

              <!-- Bottom Info -->
              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px;">
                <div style="border: 1px solid #000; padding: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
                  <div style="font-size: 9px; font-weight: bold; margin-bottom: 4px;">Trọng lượng</div>
                  <div style="font-size: 14px; font-weight: bold;">{{ donHangInfo.trong_luong_thuc || 0 }}</div>
                  <div style="font-size: 9px;">KG</div>
                </div>
                <div style="border: 1px solid #000; padding: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
                  <div style="font-size: 9px; font-weight: bold; margin-bottom: 4px;">COD</div>
                  <div style="font-size: 14px; font-weight: bold;">{{ donHangInfo.cod_tien_thu > 0 ? 'CÓ' : 'KHÔNG' }}</div>
                </div>
                <div style="border: 1px solid #000; padding: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
                  <div style="font-size: 9px; font-weight: bold; margin-bottom: 4px;">Ngày tạo đơn</div>
                  <div style="font-size: 11px; font-weight: bold;">{{ new Date(donHangInfo.thoi_gian_tao).toLocaleDateString('vi-VN') }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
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