/**
 * EXAMPLE: Cách sử dụng Vietmap Service cho các tính năng advanced
 * 
 * Các ví dụ này cho thấy cách:
 * 1. Tính toán quãng đường giữa 2 điểm (dùng cho tính cước phí)
 * 2. Tối ưu hóa tuyến đường cho nhiều điểm dừa
 * 3. Reverse geocoding (tọa độ → địa chỉ)
 */

const vietmapService = require('../services/vietmap.service');

/**
 * VÍ DỤ 1: Tính cước phí vận chuyển dựa trên khoảng cách
 * 
 * Khi tạo đơn hàng, có thể tự động tính cước phí dựa trên:
 * - Khoảng cách giữa điểm đi (bưu cục) và điểm đến (khách hàng)
 * - Loại hàng hóa
 * - Dịch vụ vận chuyển
 */
async function calculateShippingFee(example) {
  // Giả sử:
  // - Bưu cục xuất phát: Hà Nội, lat: 21.0285, lng: 105.8542
  // - Địa điểm giao: Được geocode từ địa chỉ nhập vào
  
  const buuCucStart = { lat: 21.0285, lng: 105.8542 };
  const deliveryEnd = { lat: 20.8247, lng: 106.6796 }; // Ví dụ: Hải Phòng
  
  // Gọi Vietmap Routing API để tính khoảng cách
  const routeResult = await vietmapService.calculateRoute(
    buuCucStart.lat, 
    buuCucStart.lng, 
    deliveryEnd.lat, 
    deliveryEnd.lng
  );

  if (!routeResult.success) {
    console.error('Lỗi tính toán tuyến đường:', routeResult.error);
    return null;
  }

  const distanceKm = parseFloat(routeResult.data.distanceKm);
  const durationMinutes = routeResult.data.durationMinutes;

  // Công thức tính cước phí mẫu:
  // - Cước cơ sở: 10,000 VNĐ
  // - Cước tính km: 5,000 VNĐ/km (0-30km), 4,000 VNĐ/km (>30km)
  let cuocPhi = 10000;
  if (distanceKm <= 30) {
    cuocPhi += distanceKm * 5000;
  } else {
    cuocPhi += 30 * 5000 + (distanceKm - 30) * 4000;
  }

  return {
    distanceKm: distanceKm,
    durationMinutes: durationMinutes,
    cuocPhi: Math.round(cuocPhi),
    breakdown: {
      baseFee: 10000,
      distanceFee: Math.round(cuocPhi - 10000),
    }
  };
}

/**
 * VÍ DỤ 2: Tra cứu thông tin địa điểm từ tọa độ
 * 
 * Khi tài xế quét mã và hệ thống ghi nhận GPS, có thể tự động
 * lấy thông tin địa chỉ chi tiết (quận, phường, thành phố)
 */
async function getLocationInfoFromCoordinates(lat, lng) {
  // Validate
  const validation = vietmapService.validateCoordinates(lat, lng);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  // Gọi Reverse Geocoding
  const result = await vietmapService.reverseGeocode(lat, lng);
  
  if (result.success) {
    console.log(`📍 Vị trí: ${result.data.address}`);
    console.log(`   - Phường/Xã: ${result.data.ward}`);
    console.log(`   - Quận/Huyện: ${result.data.district}`);
    console.log(`   - Tỉnh/Thành: ${result.data.city}`);
  }

  return result;
}

/**
 * VÍ DỤ 3: Tối ưu hóa tuyến đường cho nhiều điểm dừa
 * 
 * Khi có nhiều đơn hàng cần giao, có thể dùng Matrix API
 * để tính khoảng cách giữa tất cả các cặp điểm, rồi tối ưu
 * thứ tự giao hàng sao cho tổng quãng đường ngắn nhất
 */
async function optimizeDeliveryRoute(deliveryPoints) {
  // deliveryPoints: [[lat1, lng1], [lat2, lng2], [lat3, lng3], ...]
  // (bao gồm điểm xuất phát)
  
  if (deliveryPoints.length < 2) {
    return { error: 'Cần ít nhất 2 điểm' };
  }

  // Ví dụ: 1 bưu cục + 3 địa điểm giao
  const origins = [deliveryPoints[0]]; // Điểm xuất phát (bưu cục)
  const destinations = deliveryPoints.slice(1); // Các điểm giao

  const matrixResult = await vietmapService.calculateMatrix(origins, destinations);

  if (matrixResult.success) {
    console.log('Matrix API Response:', matrixResult.data);
    // Bạn có thể dùng thư viện như Traveling Salesman Problem (TSP)
    // để tối ưu thứ tự giao hàng
  }

  return matrixResult;
}

/**
 * VÍ DỤ 4: Integration vào Controller - Tạo đơn với tính cước tự động
 */
async function createOrderWithAutoFeeCalculation(req, res) {
  const {
    ten_nguoi_nhan,
    sdt_nguoi_nhan,
    dia_chi_nhan, // Địa chỉ text
    loai_hang_id,
    dich_vu_id,
    buu_cuc_id,
  } = req.body;

  try {
    // Bước 1: Geocode địa chỉ nhận hàng
    const geocodeResult = await vietmapService.geocodeAddress(dia_chi_nhan);
    if (!geocodeResult.success) {
      return res.status(400).json({ error: geocodeResult.error });
    }

    const { lat: lat_nhan, lng: lng_nhan } = geocodeResult.data.coordinates;
    const dia_chi_chuan = geocodeResult.data.standardizedAddress;

    // Bước 2: Lấy tọa độ bưu cục xuất phát
    // const buuCucStart = await getBuuCucCoordinates(buu_cuc_id);

    // Bước 3: Tính cước phí dựa trên tuyến đường
    // const feeInfo = await calculateShippingFee({
    //   from: [buuCucStart.lat, buuCucStart.lng],
    //   to: [lat_nhan, lng_nhan],
    // });

    // Bước 4: Tạo đơn hàng
    /*
    const donHang = await db.don_hang.create({
      ten_nguoi_nhan,
      sdt_nguoi_nhan,
      dia_chi_nhan: dia_chi_chuan,
      gps_lat: lat_nhan,
      gps_lng: lng_nhan,
      cuoc_phi: feeInfo.cuocPhi,
      loai_hang_id,
      dich_vu_id,
      buu_cuc_dich_id: buu_cuc_id,
      trang_thai: 'CHO_LAY',
    });
    */

    return res.status(201).json({
      success: true,
      message: 'Đơn hàng được tạo với cước phí tự động',
      // data: donHang,
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

module.exports = {
  calculateShippingFee,
  getLocationInfoFromCoordinates,
  optimizeDeliveryRoute,
  createOrderWithAutoFeeCalculation,
};
