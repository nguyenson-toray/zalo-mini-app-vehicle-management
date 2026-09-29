/**
 * CẤU HÌNH CHUYẾN CỐ ĐỊNH HÀNG NGÀY
 * - Sáng 06:30: Điểm đón → Công ty
 * - Chiều 17:15: Công ty → Điểm đón (đảo chiều)
 *
 * Xe 1 & Xe 3: Tuyến Vincom
 * Xe 2: Tuyến Dốc Sỏi
 */

const COMPANY = 'Toray - Khu công nghiệp VSIP Quảng Ngãi';

export const FIXED_TRIP_TEMPLATES = [
  // ===== XE 1 — Tuyến Vincom =====
  {
    id: 'fixed_1_morning',
    vehicleId: 1,
    tripNumber: 1,
    departTime: '06:30',
    tripName: 'Bus 1 — Sáng (Vincom → Công ty)',
    fromLocation: 'Vincom Quảng Ngãi',
    toLocation: COMPANY,
  },
  {
    id: 'fixed_1_evening',
    vehicleId: 1,
    tripNumber: 2,
    departTime: '17:15',
    tripName: 'Bus 1 — Chiều (Công ty → Vincom)',
    fromLocation: COMPANY,
    toLocation: 'Vincom Quảng Ngãi',
  },

  // ===== XE 2 — Tuyến Dốc Sỏi =====
  {
    id: 'fixed_2_morning',
    vehicleId: 2,
    tripNumber: 1,
    departTime: '06:30',
    tripName: 'Bus 2 — Sáng (Dốc Sỏi → Công ty)',
    fromLocation: 'Dốc Sỏi',
    toLocation: COMPANY,
  },
  {
    id: 'fixed_2_evening',
    vehicleId: 2,
    tripNumber: 2,
    departTime: '17:15',
    tripName: 'Bus 2 — Chiều (Công ty → Dốc Sỏi)',
    fromLocation: COMPANY,
    toLocation: 'Dốc Sỏi',
  },

  // ===== XE 3 — Tuyến Vincom =====
  {
    id: 'fixed_3_morning',
    vehicleId: 3,
    tripNumber: 1,
    departTime: '06:30',
    tripName: 'KIA 3 — Sáng (Vincom → Công ty)',
    fromLocation: 'Vincom Quảng Ngãi',
    toLocation: COMPANY,
  },
  {
    id: 'fixed_3_evening',
    vehicleId: 3,
    tripNumber: 2,
    departTime: '17:15',
    tripName: 'KIA 3 — Chiều (Công ty → Vincom)',
    fromLocation: COMPANY,
    toLocation: 'Vincom Quảng Ngãi',
  },
];
