const axios = require('axios');

/**
 * VietmapService - Xử lý tất cả các API liên quan Vietmap
 * - Geocoding (chuyển địa chỉ → tọa độ)
 * - Reverse Geocoding (chuyển tọa độ → địa chỉ)
 * - Routing (tính quãng đường, khoảng cách)
 */
class VietmapService {
  constructor() {
    // API Key từ .env
    this.apiKey = process.env.VIETMAP_API_KEY;
    
    // Axios instance
    this.client = axios.create({
      timeout: 10000,
    });
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ AUTOCOMPLETE: Gợi ý địa chỉ theo text nhập                 │
   * └─────────────────────────────────────────────────────────────┘
   */
  async autocompleteAddress(text, limit = 10) {
    try {
      const query = String(text || '').trim();
      const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);

      if (!query) {
        throw new Error('Text tìm kiếm không được để trống');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      const autocompleteUrl = `https://maps.vietmap.vn/api/autocomplete/v4?apikey=${this.apiKey}&text=${encodeURIComponent(query)}&display_type=5`;
      const response = await this.client.get(autocompleteUrl);
      const suggestions = Array.isArray(response.data) ? response.data : [];

      return {
        success: true,
        data: suggestions.slice(0, safeLimit).map((item) => ({
          ref_id: item.ref_id,
          name: item.name || null,
          display: item.display || item.name || '',
          address: item.address || null,
          province: item.province || null,
          district: item.district || null,
          ward: item.ward || null,
          lat: item.lat ?? null,
          lng: item.lng ?? null,
        })),
      };
    } catch (error) {
      console.error('[VietmapService.autocompleteAddress] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi gọi autocomplete Vietmap',
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ PLACE DETAIL: Lấy chi tiết địa điểm từ ref_id              │
   * └─────────────────────────────────────────────────────────────┘
   */
  async getPlaceByRefId(refId) {
    try {
      const safeRefId = String(refId || '').trim();

      if (!safeRefId) {
        throw new Error('ref_id không được để trống');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      const placeUrl = `https://maps.vietmap.vn/api/place/v4?apikey=${this.apiKey}&refid=${encodeURIComponent(safeRefId)}`;
      const response = await this.client.get(placeUrl);
      const detail = response.data || {};

      return {
        success: true,
        data: {
          ref_id: safeRefId,
          display: detail.display || null,
          coordinates: {
            lat: parseFloat(detail.lat),
            lng: parseFloat(detail.lng),
          },
          ward: detail.ward || null,
          district: detail.district || null,
          city: detail.city || null,
          place_type: detail.place_type || null,
        },
      };
    } catch (error) {
      console.error('[VietmapService.getPlaceByRefId] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi lấy chi tiết địa điểm',
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ GEOCODING: Chuyển địa chỉ text → tọa độ (lat, lng)         │
   * └─────────────────────────────────────────────────────────────┘
   * 
   * Bước 1: Autocomplete API - tìm ref_id từ địa chỉ
   * Bước 2: Place API - lấy tọa độ chi tiết từ ref_id
   */
  async geocodeAddress(address) {
    try {
      if (!address || !address.trim()) {
        throw new Error('Địa chỉ không được để trống');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      // Bước 1: Tìm kiếm địa chỉ bằng Autocomplete API v4
      const autocompleteUrl = `https://maps.vietmap.vn/api/autocomplete/v4?apikey=${this.apiKey}&text=${encodeURIComponent(address.trim())}&display_type=5`;
      
      const autocompleteRes = await this.client.get(autocompleteUrl);
      const suggestions = autocompleteRes.data;

      if (!suggestions || suggestions.length === 0) {
        throw new Error('Không tìm thấy địa chỉ phù hợp trên bản đồ');
      }

      // Lấy ref_id của kết quả khớp nhất (top 1)
      const bestMatch = suggestions[0];
      const refId = bestMatch.ref_id;

      // Bước 2: Lấy chi tiết tọa độ từ Place API v4
      const placeUrl = `https://maps.vietmap.vn/api/place/v4?apikey=${this.apiKey}&refid=${refId}`;
      const placeRes = await this.client.get(placeUrl);
      const placeDetails = placeRes.data;

      // Trả về kết quả chuẩn hóa
      return {
        success: true,
        data: {
          originalInput: address.trim(),
          standardizedAddress: placeDetails.display || '',
          coordinates: {
            lat: parseFloat(placeDetails.lat),
            lng: parseFloat(placeDetails.lng),
          },
          adminInfo: {
            ward: placeDetails.ward || null,
            district: placeDetails.district || null,
            city: placeDetails.city || null,
          },
          placeType: placeDetails.place_type || null,
          refId: refId, // Lưu ref_id để tham khảo
        }
      };

    } catch (error) {
      console.error('[VietmapService.geocodeAddress] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi xử lý địa chỉ qua Vietmap'
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ REVERSE GEOCODING: Chuyển tọa độ → địa chỉ text            │
   * └─────────────────────────────────────────────────────────────┘
   */
  async reverseGeocode(lat, lng) {
    try {
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        throw new Error('Tọa độ lat/lng phải là số');
      }

      if (lat < -90 || lat > 90) {
        throw new Error('Giá trị lat phải trong khoảng -90 đến 90');
      }

      if (lng < -180 || lng > 180) {
        throw new Error('Giá trị lng phải trong khoảng -180 đến 180');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      const url = `https://maps.vietmap.vn/api/reverse/v1?apikey=${this.apiKey}&lat=${lat}&lng=${lng}`;
      const response = await this.client.get(url);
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
      console.error('[VietmapService.reverseGeocode] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi reverse geocode'
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ ROUTING: Tính khoảng cách và thời gian giữa 2 điểm         │
   * └─────────────────────────────────────────────────────────────┘
   * 
   * Tính toán quãng đường, khoảng cách giữa điểm đi và điểm đến
   * Hữu ích cho tính cước phí vận chuyển
   */
  async calculateRoute(startLat, startLng, endLat, endLng) {
    try {
      if (
        typeof startLat !== 'number' || typeof startLng !== 'number' ||
        typeof endLat !== 'number' || typeof endLng !== 'number'
      ) {
        throw new Error('Tọa độ phải là số');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      const routeUrl = `https://maps.vietmap.vn/api/route/v4?apikey=${this.apiKey}&start=${startLng},${startLat}&end=${endLng},${endLat}&version=2`;
      const response = await this.client.get(routeUrl);
      const routeData = response.data;

      if (!routeData.route || routeData.route.length === 0) {
        throw new Error('Không tìm được tuyến đường hợp lệ');
      }

      const route = routeData.route[0];

      return {
        success: true,
        data: {
          distance: route.distance || 0, // Khoảng cách (m)
          duration: route.duration || 0, // Thời gian (s)
          distanceKm: (route.distance / 1000).toFixed(2), // Khoảng cách (km)
          durationMinutes: Math.ceil(route.duration / 60), // Thời gian (phút)
          waypoints: route.waypoints || [], // Danh sách điểm trên đường đi
          geometry: route.geometry || null, // GeoJSON geometry
        }
      };

    } catch (error) {
      console.error('[VietmapService.calculateRoute] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi tính toán tuyến đường'
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ MATRIX: Tính khoảng cách giữa nhiều điểm                   │
   * └─────────────────────────────────────────────────────────────┘
   * 
   * Hữu ích khi cần tối ưu hóa tuyến đường cho nhiều đơn hàng
   */
  async calculateMatrix(origins, destinations) {
    try {
      if (!Array.isArray(origins) || !Array.isArray(destinations)) {
        throw new Error('Origins và destinations phải là mảng các tọa độ [lat, lng]');
      }

      if (!this.apiKey) {
        throw new Error('VIETMAP_API_KEY chưa được cấu hình');
      }

      // Xây dựng mảng point
      const points = [];
      origins.forEach(([lat, lng]) => points.push(`${lat},${lng}`));
      const originCount = points.length;
      destinations.forEach(([lat, lng]) => points.push(`${lat},${lng}`));

      // Tính toán chỉ số (index) cho sources và destinations
      const sourcesIndices = Array.from({ length: originCount }, (_, i) => i).join(';');
      const destinationsIndices = Array.from({ length: destinations.length }, (_, i) => i + originCount).join(';');

      let matrixUrl = `https://maps.vietmap.vn/api/matrix?api-version=1.1&apikey=${this.apiKey}&sources=${sourcesIndices}&destinations=${destinationsIndices}&annotation=distance`;
      
      points.forEach(p => {
        matrixUrl += `&point=${p}`;
      });

      const response = await this.client.get(matrixUrl);
      
      return {
        success: true,
        data: response.data
      };

    } catch (error) {
      console.error('[VietmapService.calculateMatrix] Error:', error.message);
      return {
        success: false,
        error: error.message || 'Lỗi khi tính ma trận khoảng cách'
      };
    }
  }

  /**
   * ┌─────────────────────────────────────────────────────────────┐
   * │ Validate Coordinates                                        │
   * └─────────────────────────────────────────────────────────────┘
   */
  validateCoordinates(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return { valid: false, error: 'Tọa độ phải là số' };
    }
    if (lat < -90 || lat > 90) {
      return { valid: false, error: 'Lat phải trong [-90, 90]' };
    }
    if (lng < -180 || lng > 180) {
      return { valid: false, error: 'Lng phải trong [-180, 180]' };
    }
    return { valid: true };
  }
}

module.exports = new VietmapService();
