const axios = require('axios');

/**
 * Geocoding Service - Chuyển đổi địa chỉ thành tọa độ (lat, lng) sử dụng Vietmap API
 * https://vietmap.vn/
 */

const geocodingClient = axios.create({
  timeout: 10000,
});

/**
 * Geocode địa chỉ → tọa độ (lat, lng) sử dụng Vietmap
 * 
 * @param {string} userInput - Địa chỉ cần geocode (VD: "197 Trần Phú, Hà Nội")
 * @param {string} apiKey - Vietmap API Key
 * @returns {Promise<Object>} { success, data: { lat, lng, address }, error }
 */
async function geocodeAddress(userInput, apiKey) {
  try {
    if (!userInput || !apiKey) {
      return {
        success: false,
        error: 'Thiếu thông tin địa chỉ hoặc API key'
      };
    }

    // BƯỚC 1: Gọi Autocomplete API để chuẩn hóa và lấy ref_id
    const autocompleteUrl = `https://maps.vietmap.vn/api/autocomplete/v4?apikey=${apiKey}&text=${encodeURIComponent(userInput)}&display_type=5`;
    const autocompleteResponse = await geocodingClient.get(autocompleteUrl);
    
    const suggestions = autocompleteResponse.data;
    
    if (!suggestions || suggestions.length === 0) {
      return {
        success: false,
        error: 'Không tìm thấy địa chỉ phù hợp trên bản đồ'
      };
    }

    // Lấy ref_id của kết quả khớp nhất (top 1)
    const bestMatch = suggestions[0];
    const refId = bestMatch.ref_id;

    // BƯỚC 2: Gọi Place API thông qua ref_id để lấy tọa độ (lat, lng)
    const placeUrl = `https://maps.vietmap.vn/api/place/v4?apikey=${apiKey}&refid=${refId}`;
    const placeResponse = await geocodingClient.get(placeUrl);
    const placeDetails = placeResponse.data;

    // Trả về kết quả chứa tọa độ và địa chỉ đã chuẩn hóa
    return {
      success: true,
      data: {
        originalInput: userInput,
        standardizedAddress: placeDetails.display,
        coordinates: {
          lat: placeDetails.lat,
          lng: placeDetails.lng
        },
        adminInfo: {
          ward: placeDetails.ward || null,
          district: placeDetails.district || null,
          city: placeDetails.city || null,
        },
        // Lưu thêm thông tin chi tiết từ Vietmap
        vietmapData: {
          ref_id: refId,
          place_type: placeDetails.place_type || null,
        }
      }
    };

  } catch (error) {
    console.error('❌ Lỗi geocoding:', error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Lỗi kết nối Vietmap API'
    };
  }
}

/**
 * Reverse geocode - Lấy địa chỉ từ tọa độ (lat, lng)
 * @param {number} lat - Vĩ độ
 * @param {number} lng - Kinh độ
 * @param {string} apiKey - Vietmap API Key
 * @returns {Promise<Object>} { success, data: { address, ward, district, city }, error }
 */
async function reverseGeocode(lat, lng, apiKey) {
  try {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !apiKey) {
      return {
        success: false,
        error: 'Tọa độ hoặc API key không hợp lệ'
      };
    }

    const url = `https://maps.vietmap.vn/api/reverse/v1?apikey=${apiKey}&lat=${lat}&lng=${lng}`;
    const response = await geocodingClient.get(url);
    const result = response.data;

    return {
      success: true,
      data: {
        address: result.display || null,
        ward: result.ward || null,
        district: result.district || null,
        city: result.city || null,
        coordinates: { lat, lng }
      }
    };

  } catch (error) {
    console.error('❌ Lỗi reverse geocoding:', error.message);
    return {
      success: false,
      error: 'Lỗi kết nối Vietmap API'
    };
  }
}

module.exports = {
  geocodeAddress,
  reverseGeocode,
};
