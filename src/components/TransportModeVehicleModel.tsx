import React, { useId, useMemo, useState } from 'react';
import { MapPin, Pause, Play } from 'lucide-react';
import type { Language, TransportationMode } from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import { formatKm, formatVnd, stripVietnameseDiacritics } from '@/src/i18n/format';
import { getLocalizedStopCopy } from '@/src/i18n/data/vehicleModel';

interface ModelStop {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  y: number;
  note: string;
  isHub?: boolean;
  isConstruction?: boolean;
  destinationId?: string;
}

interface ModeVariant {
  id: string;
  label: string;
  pathD: string;
  secondaryPathD?: string;
  stops: ModelStop[];
  trackLabel: string;
}

interface TransportModeVehicleModelProps {
  mode: TransportationMode;
  compact?: boolean;
  onSelectDestinationId?: (destinationId: string) => void;
}

function getVariantsForGroup(group: TransportationMode['group']): ModeVariant[] {
  switch (group) {
    case 'bus':
      return [
        {
          id: 'vinbus_17_19',
          label: 'Tuyến 17 & 19',
          trackLabel: '50.000đ/lượt · Trục Tây – Bắc đảo',
          pathD: 'M 42,102 C 145,102 185,78 275,78 C 365,78 400,100 498,96',
          stops: [
            {
              id: 'b_intercon',
              label: 'InterContinental (Bãi Trường)',
              shortLabel: 'Bãi Trường',
              x: 42,
              y: 102,
              note: 'Điểm đầu Tuyến 19 phục vụ chuỗi khu nghỉ dưỡng Bãi Trường.',
            },
            {
              id: 'b_airport',
              label: 'Sân bay Quốc tế Phú Quốc',
              shortLabel: 'Sân bay PQC',
              x: 132,
              y: 94,
              isHub: true,
              note: 'Điểm đón Tuyến 17 & 19 (Tuyến 19: 06:15–23:00; Tuyến 17 theo giờ bay).',
            },
            {
              id: 'b_dd',
              label: 'Chợ đêm Dương Đông',
              shortLabel: 'Dương Đông',
              x: 256,
              y: 78,
              isHub: true,
              destinationId: 'dest_night_market',
              note: 'Trạm Chùa Sùng Hưng — nút trung chuyển cả 3 tuyến VinBus 17, 19, 20.',
            },
            {
              id: 'b_ol',
              label: 'Ngã 3 Ông Lang',
              shortLabel: 'Ông Lang',
              x: 374,
              y: 89,
              destinationId: 'dest_ong_lang',
              note: 'Điểm dừng gần nhất để đi bộ hoặc gọi xe ~1,3 km ra Bãi Ông Lang.',
            },
            {
              id: 'b_gw',
              label: 'Bãi đỗ xe T2 Grand World',
              shortLabel: 'Grand World',
              x: 498,
              y: 96,
              isHub: true,
              destinationId: 'dest_grand_world',
              note: 'Điểm cuối tuyến 17/19/20, đổi sang Shuttle miễn phí đi VinWonders & Safari.',
            },
          ],
        },
        {
          id: 'vinbus_20',
          label: 'Tuyến 20 & Nội khu',
          trackLabel: '50.000đ/lượt · Nội khu miễn phí',
          pathD: 'M 42,96 C 140,96 205,76 285,84 C 365,92 425,98 498,98',
          stops: [
            {
              id: 'b20_bv',
              label: 'Cảng tàu cao tốc Bãi Vòng',
              shortLabel: 'Cảng Bãi Vòng',
              x: 42,
              y: 96,
              isHub: true,
              note: 'Điểm đầu Tuyến 20 (05:40–16:10), đón khách tàu từ Rạch Giá & Hà Tiên.',
            },
            {
              id: 'b20_st',
              label: 'Khu du lịch Suối Tranh',
              shortLabel: 'Suối Tranh',
              x: 152,
              y: 88,
              destinationId: 'dest_suoi_tranh',
              note: 'Dừng trực tiếp trên trục ĐT.47 trước khi về trung tâm Dương Đông.',
            },
            {
              id: 'b20_dd',
              label: 'Trung tâm Dương Đông',
              shortLabel: 'Dương Đông',
              x: 266,
              y: 82,
              isHub: true,
              destinationId: 'dest_dinh_cau',
              note: 'Lưu ý: Tuyến 20 đi Bắc đảo, không chạy xuống khu vực Nam đảo.',
            },
            {
              id: 'b20_gw',
              label: 'Grand World T2',
              shortLabel: 'Grand World',
              x: 388,
              y: 93,
              isHub: true,
              destinationId: 'dest_grand_world',
              note: 'Chuyển sang xe buýt điện nội khu Vinpearl hoàn toàn miễn phí.',
            },
            {
              id: 'b20_sf',
              label: 'VinWonders & Vinpearl Safari',
              shortLabel: 'VinWonders/Safari',
              x: 498,
              y: 98,
              destinationId: 'dest_safari',
              note: 'Xe buýt điện nội khu chạy liên tục kết nối hai công viên Bắc đảo.',
            },
          ],
        },
      ];

    case 'taxi':
      return [
        {
          id: 'taxi_all_island',
          label: 'Phủ sóng toàn đảo 24/7',
          trackLabel: 'Xanh SM mở cửa 10.000đ · Đón tận nơi',
          pathD: 'M 42,98 C 145,98 205,74 285,84 C 375,95 425,100 498,92',
          stops: [
            {
              id: 'tx_air',
              label: 'Cảng HKQT Phú Quốc',
              shortLabel: 'Sân bay PQC',
              x: 42,
              y: 98,
              isHub: true,
              note: 'Bãi đón Xanh SM & taxi truyền thống ngay trước sảnh ga đến.',
            },
            {
              id: 'tx_bv',
              label: 'Cảng Bãi Vòng',
              shortLabel: 'Cảng Bãi Vòng',
              x: 152,
              y: 90,
              note: 'Chặng Bãi Vòng ↔ An Thới/Sunset Town tham khảo ~350.000 – 500.000 VNĐ/chuyến.',
            },
            {
              id: 'tx_dd',
              label: 'Trung tâm Dương Đông',
              shortLabel: 'Dương Đông',
              x: 266,
              y: 81,
              destinationId: 'dest_dinh_cau',
              note: 'Đặt qua ứng dụng Xanh SM/Grab để biết trước giá cước dự kiến.',
            },
            {
              id: 'tx_bs',
              label: 'Bãi Sao (Chưa có xe buýt)',
              shortLabel: 'Bãi Sao',
              x: 384,
              y: 95,
              destinationId: 'dest_bai_sao',
              note: 'Taxi là phương tiện thuận tiện nhất tới các bãi biển Nam đảo không có tuyến buýt.',
            },
            {
              id: 'tx_st',
              label: 'Thị trấn Hoàng Hôn (Sunset Town)',
              shortLabel: 'Sunset Town',
              x: 498,
              y: 92,
              isHub: true,
              destinationId: 'dest_sunset_town',
              note: 'Đưa đón tận cửa các khách sạn và Ga Ánh Dương cáp treo Hòn Thơm.',
            },
          ],
        },
      ];

    case 'electric_car':
      return [
        {
          id: 'ecar_complexes',
          label: 'Nội khu Bắc & Nam đảo',
          trackLabel: 'Shuttle Vinpearl miễn phí · Buggy khu phố',
          pathD: 'M 46,96 L 494,96',
          stops: [
            {
              id: 'ec_gw',
              label: 'Bãi đỗ xe T2 Grand World',
              shortLabel: 'Grand World',
              x: 46,
              y: 96,
              isHub: true,
              destinationId: 'dest_grand_world',
              note: 'Trạm đón chính di chuyển quanh kênh đào Venice và khu phố Bắc đảo.',
            },
            {
              id: 'ec_vw',
              label: 'Cổng VinWonders Phú Quốc',
              shortLabel: 'VinWonders',
              x: 162,
              y: 96,
              destinationId: 'dest_vinwonders',
              note: 'Xe buýt điện nội khu Vinpearl trung chuyển miễn phí từ Grand World.',
            },
            {
              id: 'ec_sf',
              label: 'Cổng Vinpearl Safari',
              shortLabel: 'Safari',
              x: 274,
              y: 96,
              destinationId: 'dest_safari',
              note: 'Kết hợp xe điện nội khu giúp gia đình di chuyển nhẹ nhàng giữa các công viên.',
            },
            {
              id: 'ec_dd',
              label: 'Phố Chợ đêm Dương Đông',
              shortLabel: 'Dương Đông',
              x: 384,
              y: 96,
              destinationId: 'dest_night_market',
              note: 'Xe điện chở khách đoạn ngắn trong khu trung tâm (hỏi rõ giá theo lượt trước khi lên).',
            },
            {
              id: 'ec_st',
              label: 'Phố đi bộ Sunset Town',
              shortLabel: 'Sunset Town',
              x: 494,
              y: 96,
              isHub: true,
              destinationId: 'dest_sunset_town',
              note: 'Buggy đưa khách dạo khu đồi Địa Trung Hải, Cầu Hôn và chợ đêm Vui-Fest.',
            },
          ],
        },
      ];

    case 'lrt':
      return [
        {
          id: 'lrt_phase_1',
          label: 'LRT Đoạn 1 (Đang thi công)',
          trackLabel: '17,59 km dọc ĐT.975 · Dự kiến chạy thử 10/2027',
          pathD: 'M 48,74 L 492,74',
          stops: [
            {
              id: 'lrt_ap',
              label: 'Ga LRT Sân bay Phú Quốc (Đang xây dựng)',
              shortLabel: 'Ga Sân bay (2027)',
              x: 48,
              y: 74,
              isHub: true,
              isConstruction: true,
              note: 'Điểm đầu tuyến LRT Đoạn 1 kết nối nhà ga Sân bay Quốc tế Phú Quốc.',
            },
            {
              id: 'lrt_m1',
              label: 'Cụm ga dọc dải phân cách ĐT.975',
              shortLabel: 'Ga ĐT.975 (Bãi Trường)',
              x: 196,
              y: 74,
              isConstruction: true,
              note: 'Khổ đường đôi 1.435mm đi qua trục nghỉ dưỡng Bãi Trường (~6–7 ga toàn tuyến).',
            },
            {
              id: 'lrt_m2',
              label: 'Depot & Cụm ga Nam ĐT.975',
              shortLabel: 'Khu Depot · Nam ĐT.975',
              x: 344,
              y: 74,
              isConstruction: true,
              note: 'Tốc độ thiết kế 70–100 km/h, dự kiến rút ngắn hành trình còn ~20 phút.',
            },
            {
              id: 'lrt_apec',
              label: 'Ga LRT Đại lộ APEC & Trung tâm Hội nghị',
              shortLabel: 'Đại lộ APEC (2027)',
              x: 492,
              y: 74,
              isHub: true,
              isConstruction: true,
              destinationId: 'dest_sunset_town',
              note: 'Chưa khai thác thương mại — hiện nay vui lòng dùng Taxi hoặc ô-tô thay thế.',
            },
          ],
        },
      ];

    case 'coach':
      return [
        {
          id: 'coach_port_shuttle',
          label: 'Trung chuyển Bến tàu & Tour đoàn',
          trackLabel: 'Theo giờ tàu cập Cảng Bãi Vòng & lịch đoàn',
          pathD: 'M 46,98 C 165,98 220,82 325,82 C 415,82 445,96 496,96',
          stops: [
            {
              id: 'co_bv',
              label: 'Bãi xe Cảng tàu cao tốc Bãi Vòng',
              shortLabel: 'Cảng Bãi Vòng',
              x: 46,
              y: 98,
              isHub: true,
              note: 'Xe trung chuyển của các hãng tàu cao tốc Rạch Giá/Hà Tiên đón khách tại bến.',
            },
            {
              id: 'co_hn',
              label: 'Ngã ba Hàm Ninh – ĐT.47',
              shortLabel: 'Trục ĐT.47',
              x: 185,
              y: 90,
              destinationId: 'dest_ham_ninh',
              note: 'Tuyến trục Đông đảo đưa đoàn khách vào trung tâm hoặc nối đường đi Nam đảo.',
            },
            {
              id: 'co_dd',
              label: 'Trung tâm phường Dương Đông',
              shortLabel: 'Dương Đông',
              x: 335,
              y: 82,
              isHub: true,
              destinationId: 'dest_night_market',
              note: 'Trả khách dọc các trục đường chính trung tâm đảo.',
            },
            {
              id: 'co_ht',
              label: 'Cụm khách sạn Trần Hưng Đạo / Tour đoàn',
              shortLabel: 'Khách sạn / Điểm tour',
              x: 496,
              y: 96,
              note: 'Xe hợp đồng 16–45 chỗ phục vụ đoàn gia đình lớn theo lịch trình riêng.',
            },
          ],
        },
      ];

    case 'motorbike':
      return [
        {
          id: 'moto_scenic',
          label: 'Cung đường tự túc cơ động',
          trackLabel: 'Giao xe tại Dương Đông / Sân bay · Đường nhỏ vào làng chài',
          pathD: 'M 44,102 C 120,76 205,104 285,80 C 365,62 425,102 496,92',
          stops: [
            {
              id: 'mb_dd',
              label: 'Trung tâm Dương Đông (Nhận xe)',
              shortLabel: 'Dương Đông',
              x: 44,
              y: 102,
              isHub: true,
              destinationId: 'dest_dinh_cau',
              note: 'Khu vực tập trung nhiều cửa hàng giao xe tận khách sạn hoặc sân bay.',
            },
            {
              id: 'mb_ol',
              label: 'Bãi Ông Lang',
              shortLabel: 'Ông Lang',
              x: 152,
              y: 89,
              destinationId: 'dest_ong_lang',
              note: 'Cung đường ven biển Tây bằng phẳng, dễ dừng ngắm hoàng hôn.',
            },
            {
              id: 'mb_rv',
              label: 'Làng chài Rạch Vẹm (Lưu ý đường đất)',
              shortLabel: 'Rạch Vẹm',
              x: 268,
              y: 84,
              destinationId: 'dest_rach_vem',
              note: 'Chưa có xe buýt vào bãi; một số đoạn đường đất đỏ cần chạy chậm cẩn thận.',
            },
            {
              id: 'mb_hn',
              label: 'Suối Tranh & Làng chài Hàm Ninh',
              shortLabel: 'Hàm Ninh',
              x: 382,
              y: 78,
              destinationId: 'dest_ham_ninh',
              note: 'Thuận tiện ghé ăn hải sản nhà bè và ngắm bình minh bờ Đông.',
            },
            {
              id: 'mb_bs',
              label: 'Bãi Sao / Nam đảo',
              shortLabel: 'Bãi Sao',
              x: 496,
              y: 92,
              destinationId: 'dest_bai_sao',
              note: 'Lưu ý: Từ Bắc đảo xuống Nam đảo dài ~45–50 km, nên tách ngày để tránh mệt.',
            },
          ],
        },
      ];

    case 'self_drive_car':
      return [
        {
          id: 'car_highway',
          label: 'Trục đường nhựa xuyên đảo',
          trackLabel: 'ĐT.973 · ĐT.975 · ĐT.47 · Có tài xế hoặc tự lái',
          pathD: 'M 44,96 L 496,96',
          stops: [
            {
              id: 'car_ap',
              label: 'Sân bay Phú Quốc (Nhận xe)',
              shortLabel: 'Sân bay PQC',
              x: 44,
              y: 96,
              isHub: true,
              note: 'Hỗ trợ giao xe 4–7 chỗ tại sân bay hoặc sảnh khách sạn.',
            },
            {
              id: 'car_hn',
              label: 'Làng chài Hàm Ninh (ĐT.47)',
              shortLabel: 'Hàm Ninh',
              x: 158,
              y: 96,
              destinationId: 'dest_ham_ninh',
              note: 'Đường nhựa khang trang thuận tiện cho gia đình đi tour Đông – Nam đảo.',
            },
            {
              id: 'car_hq',
              label: 'Chùa Hộ Quốc',
              shortLabel: 'Chùa Hộ Quốc',
              x: 270,
              y: 96,
              destinationId: 'dest_ho_quoc',
              note: 'Che nắng mưa tốt, dễ ghép cụm tham quan buổi sáng ở bờ Đông Nam.',
            },
            {
              id: 'car_bs',
              label: 'Bãi Sao & Nhà tù Phú Quốc',
              shortLabel: 'Bãi Sao',
              x: 384,
              y: 96,
              destinationId: 'dest_bai_sao',
              note: 'Chở nhiều hành lý, đồ tắm biển thoải mái trên trục ĐT.46.',
            },
            {
              id: 'car_st',
              label: 'Thị trấn Hoàng Hôn (ĐT.975)',
              shortLabel: 'Sunset Town',
              x: 496,
              y: 96,
              isHub: true,
              destinationId: 'dest_sunset_town',
              note: 'Chạy thẳng theo đại lộ ĐT.975 nối về Sân bay hoặc Dương Đông.',
            },
          ],
        },
      ];

    case 'boat_ferry':
    default:
      return [
        {
          id: 'sea_and_cable',
          label: 'Cáp treo 3 dây & Cano quần đảo',
          trackLabel: 'Ga Ánh Dương ⇄ Hòn Thơm · Cảng An Thới → Cụm đảo',
          pathD: 'M 48,116 C 145,112 245,120 355,114 C 415,111 455,115 496,115',
          secondaryPathD: 'M 54,66 Q 155,44 256,64',
          stops: [
            {
              id: 'bf_st',
              label: 'Ga Ánh Dương (Sunset Town)',
              shortLabel: 'Ga Ánh Dương',
              x: 54,
              y: 66,
              isHub: true,
              destinationId: 'dest_sunset_town',
              note: 'Ga khởi hành tuyến cáp treo 3 dây vượt biển ra đảo Hòn Thơm.',
            },
            {
              id: 'bf_ht',
              label: 'Ga Hòn Thơm (Aquatopia)',
              shortLabel: 'Đảo Hòn Thơm',
              x: 256,
              y: 64,
              isHub: true,
              destinationId: 'dest_hon_thom',
              note: 'Đảo lớn nhất phía Nam với công viên nước Aquatopia và bãi biển Bãi Trào.',
            },
            {
              id: 'bf_port',
              label: 'Cảng An Thới (Bến Cano)',
              shortLabel: 'Cảng An Thới',
              x: 112,
              y: 115,
              isHub: true,
              note: 'Cảng xuất phát cano cao tốc (ngoài ra Cảng Bãi Vòng đón tàu Rạch Giá/Hà Tiên).',
            },
            {
              id: 'bf_mt',
              label: 'Hòn Móng Tay & Hòn Gầm Ghì',
              shortLabel: 'Móng Tay · Gầm Ghì',
              x: 344,
              y: 114,
              destinationId: 'dest_an_thoi_islands',
              note: 'Điểm lặn ống thở ngắm rạn san hô tự nhiên (chú ý sóng gió mùa Tây Nam).',
            },
            {
              id: 'bf_mr',
              label: 'Hòn Mây Rút & Bãi Vòng (Tàu đất liền)',
              shortLabel: 'Mây Rút · Cảng Bãi Vòng',
              x: 492,
              y: 115,
              destinationId: 'dest_an_thoi_islands',
              note: 'Kết thúc tour đảo hoặc nối chuyến tàu cao tốc đất liền tại Cảng Bãi Vòng.',
            },
          ],
        },
      ];
  }
}

// Reusable detailed vehicle graphic per mode (centered at 0,0)
export const VehicleSprite: React.FC<{ group: TransportationMode['group']; color: string }> = ({
  group,
  color,
}) => {
  switch (group) {
    case 'bus':
      return (
        <g>
          {/* Shadow */}
          <ellipse cx="0" cy="10" rx="19" ry="3" fill="#0F172A" fillOpacity="0.18" />
          {/* Bus body */}
          <rect x="-18" y="-11" width="36" height="17" rx="4" fill={color} stroke="#FFFFFF" strokeWidth="1.2" />
          {/* Roof AC unit */}
          <rect x="-9" y="-13.5" width="14" height="2.5" rx="1" fill="#E2E8F0" />
          {/* Windows */}
          <rect x="-14" y="-8" width="7" height="6" rx="1" fill="#E0F2FE" />
          <rect x="-5" y="-8" width="7" height="6" rx="1" fill="#E0F2FE" />
          <rect x="4" y="-8" width="11" height="7" rx="1.5" fill="#BAE6FD" />
          {/* Green electric stripe */}
          <line x1="-17" y1="2" x2="17" y2="2" stroke="#FFCC00" strokeWidth="1.5" />
          {/* Headlight glow */}
          <circle cx="17.5" cy="2.5" r="1.5" fill="#FEF08A" />
          {/* Wheels */}
          <circle cx="-10" cy="7" r="3.4" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="10" cy="7" r="3.4" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'taxi':
      return (
        <g>
          <ellipse cx="0" cy="9" rx="16" ry="2.6" fill="#0F172A" fillOpacity="0.18" />
          {/* Roof Taxi Light */}
          <rect x="-4" y="-12.5" width="8" height="3" rx="1" fill="#FFCC00" stroke="#0F172A" strokeWidth="0.6" />
          {/* Car chassis */}
          <path
            d="M-15,0 L-11,-8 C-9,-9.5 4,-9.5 7,-8 L13,-1 L16,0 L16,5.5 L-16,5.5 L-16,0 Z"
            fill={color}
            stroke="#FFFFFF"
            strokeWidth="1.1"
          />
          <path d="M-9,-7 L-2,-7 L-2,-1.5 L-11,-1.5 Z" fill="#E0F2FE" />
          <path d="M0,-7 L6,-7 L10,-1.5 L0,-1.5 Z" fill="#E0F2FE" />
          <circle cx="15.5" cy="2" r="1.3" fill="#FEF08A" />
          <circle cx="-9" cy="6" r="3.1" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="9.5" cy="6" r="3.1" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'electric_car':
      return (
        <g>
          <ellipse cx="0" cy="9" rx="16" ry="2.5" fill="#0F172A" fillOpacity="0.16" />
          {/* Open-air buggy canopy & pillars */}
          <rect x="-14" y="-11" width="28" height="2.8" rx="1.2" fill="#FFFFFF" stroke={color} strokeWidth="1" />
          <line x1="-11" y1="-8.5" x2="-11" y2="0" stroke="#475569" strokeWidth="1.3" />
          <line x1="0" y1="-8.5" x2="0" y2="0" stroke="#475569" strokeWidth="1.3" />
          <line x1="10" y1="-8.5" x2="11" y2="0" stroke="#475569" strokeWidth="1.3" />
          {/* Base deck */}
          <rect x="-15" y="0" width="30" height="6" rx="2.5" fill={color} stroke="#FFFFFF" strokeWidth="1" />
          {/* Seats */}
          <rect x="-9" y="-3" width="5" height="3" rx="0.8" fill="#334155" />
          <rect x="2" y="-3" width="5" height="3" rx="0.8" fill="#334155" />
          <circle cx="-9" cy="6.5" r="2.8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="9" cy="6.5" r="2.8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'lrt':
      return (
        <g>
          {/* Elevated 2-car sleek light rail train */}
          <rect x="-28" y="-10" width="26" height="12" rx="3" fill="#AB69CE" stroke="#FFFFFF" strokeWidth="1" />
          <rect x="0" y="-10" width="28" height="12" rx="4" fill="#9333EA" stroke="#FFFFFF" strokeWidth="1" />
          {/* Articulated connector */}
          <rect x="-2" y="-8.5" width="3" height="9" fill="#475569" />
          {/* Windows */}
          <rect x="-24" y="-7.5" width="18" height="4.5" rx="1" fill="#F3E8FF" />
          <rect x="3" y="-7.5" width="16" height="4.5" rx="1" fill="#F3E8FF" />
          <path d="M21,-7.5 L26,-2 L21,-2 Z" fill="#E0F2FE" />
          {/* Gold APEC trim */}
          <line x1="-27" y1="-0.5" x2="27" y2="-0.5" stroke="#FFCC00" strokeWidth="1.2" />
          {/* Pantograph */}
          <path d="M-14,-10 L-10,-14 L-6,-10" fill="none" stroke="#64748B" strokeWidth="1" />
        </g>
      );

    case 'coach':
      return (
        <g>
          <ellipse cx="0" cy="10" rx="19" ry="2.8" fill="#0F172A" fillOpacity="0.18" />
          <rect x="-18" y="-12" width="36" height="18" rx="4" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />
          <rect x="-15" y="-9" width="29" height="6.5" rx="1.5" fill="#E0F2FE" />
          <line x1="-5" y1="-9" x2="-5" y2="-2.5" stroke="#F59E0B" strokeWidth="1" />
          <line x1="5" y1="-9" x2="5" y2="-2.5" stroke="#F59E0B" strokeWidth="1" />
          <rect x="-16" y="1" width="32" height="2" fill="#0F172A" fillOpacity="0.2" />
          <circle cx="-10" cy="6.8" r="3.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="10" cy="6.8" r="3.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'motorbike':
      return (
        <g>
          <ellipse cx="0" cy="9" rx="11" ry="2" fill="#0F172A" fillOpacity="0.15" />
          {/* Scooter frame */}
          <path d="M-9,4 L-4,-3 L4,-3 L8,4" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
          {/* Rider & helmet */}
          <circle cx="-1" cy="-10" r="3.2" fill="#0F172A" />
          <path d="M-2,-11.5 A3.2,3.2 0 0,1 2.2,-10" fill={color} />
          <path d="M-2,-7 L2,-2 L6,-4" fill="none" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
          {/* Front shield */}
          <path d="M5,-6 L9,3" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          {/* Wheels */}
          <circle cx="-8" cy="5.5" r="3.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="8.5" cy="5.5" r="3.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'self_drive_car':
      return (
        <g>
          <ellipse cx="0" cy="9" rx="17" ry="2.6" fill="#0F172A" fillOpacity="0.16" />
          {/* SUV Body */}
          <path
            d="M-16,-1 L-12,-9 L6,-9 L12,-2 L16,-1 L16,5.5 L-16,5.5 Z"
            fill={color}
            stroke="#FFFFFF"
            strokeWidth="1.1"
          />
          <rect x="-10" y="-7" width="6.5" height="4.5" rx="0.8" fill="#E0F2FE" />
          <path d="M-1.5,-7 L5,-7 L9.5,-2.5 L-1.5,-2.5 Z" fill="#E0F2FE" />
          {/* Roof rack */}
          <line x1="-10" y1="-10.5" x2="4" y2="-10.5" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="15.5" cy="2" r="1.4" fill="#FEF08A" />
          <circle cx="-9.5" cy="6" r="3.3" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
          <circle cx="10" cy="6" r="3.3" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1" />
        </g>
      );

    case 'boat_ferry':
    default:
      return (
        <g>
          {/* Speedboat / Cano hull with water wake */}
          <path
            d="M-24,4 Q-16,1 -12,4"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeOpacity="0.85"
          />
          <path
            d="M-14,4 L12,4 L18,-1 L10,-3 L-13,-3 Z"
            fill="#FFFFFF"
            stroke="#0284C7"
            strokeWidth="1.2"
          />
          <path d="M-7,-3 L5,-3 L8,-7 L-5,-7 Z" fill={color} />
          <rect x="-3" y="-6" width="8" height="2.2" rx="0.6" fill="#E0F2FE" />
        </g>
      );
  }
};

function getLocalizedVariantMeta(
  variantId: string,
  lang: Language,
  fallbackLabel: string,
  fallbackTrack: string
): { label: string; trackLabel: string } {
  if (lang === 'vi') return { label: fallbackLabel, trackLabel: fallbackTrack };
  const map: Record<string, Record<Exclude<Language, 'vi'>, { label: string; trackLabel: string }>> = {
    vinbus_17_19: {
      en: { label: 'Routes 17 & 19', trackLabel: `${formatVnd(50000, 'en')}/ride · West–North Axis` },
      zh: { label: '17 & 19 号线', trackLabel: `${formatVnd(50000, 'zh')}/次 · 西线至北岛` },
      fr: { label: 'Lignes 17 & 19', trackLabel: `${formatVnd(50000, 'fr')}/trajet · Axe Ouest–Nord` },
      ru: { label: 'Маршруты 17 и 19', trackLabel: `${formatVnd(50000, 'ru')} · Запад–Север` },
      es: { label: 'Líneas 17 y 19', trackLabel: `${formatVnd(50000, 'es')}/viaje · Eje Oeste–Norte` },
      ko: { label: '17·19번 노선', trackLabel: `${formatVnd(50000, 'ko')}/회 · 서부~북부` },
    },
    vinbus_20: {
      en: { label: 'Route 20 & Shuttle', trackLabel: `${formatVnd(50000, 'en')}/ride · Free internal shuttle` },
      zh: { label: '20 号线与景区接驳', trackLabel: `${formatVnd(50000, 'zh')}/次 · 景区内免费` },
      fr: { label: 'Ligne 20 & Navette', trackLabel: `${formatVnd(50000, 'fr')}/trajet · Navette gratuite` },
      ru: { label: 'Маршрут 20 и шаттл', trackLabel: `${formatVnd(50000, 'ru')} · Бесплатный шаттл` },
      es: { label: 'Línea 20 y lanzadera', trackLabel: `${formatVnd(50000, 'es')}/viaje · Lanzadera gratis` },
      ko: { label: '20번 및 내부 셔틀', trackLabel: `${formatVnd(50000, 'ko')}/회 · 내부 셔틀 무료` },
    },
    taxi_all_island: {
      en: { label: 'Island-wide 24/7', trackLabel: `Xanh SM base ${formatVnd(10000, 'en')} · Door-to-door` },
      zh: { label: '全岛 24/7 覆盖', trackLabel: `Xanh SM 起步 ${formatVnd(10000, 'zh')} · 门到门` },
      fr: { label: 'Toute l’île 24h/24', trackLabel: `Xanh SM dès ${formatVnd(10000, 'fr')} · Porte-à-porte` },
      ru: { label: 'По всему острову 24/7', trackLabel: `Xanh SM от ${formatVnd(10000, 'ru')} · До двери` },
      es: { label: 'Toda la isla 24/7', trackLabel: `Xanh SM desde ${formatVnd(10000, 'es')} · Puerta a puerta` },
      ko: { label: '전 지역 24/7', trackLabel: `Xanh SM 기본 ${formatVnd(10000, 'ko')} · 도어 투 도어` },
    },
    ecar_complexes: {
      en: { label: 'North & South Complexes', trackLabel: 'Free Vinpearl shuttle · Town buggy' },
      zh: { label: '北岛与南岛景区内', trackLabel: '珍珠免费接驳 · 小镇电瓶车' },
      fr: { label: 'Complexes Nord & Sud', trackLabel: 'Navette Vinpearl gratuite · Buggy' },
      ru: { label: 'Комплексы Север и Юг', trackLabel: 'Бесплатный шаттл Vinpearl · Багги' },
      es: { label: 'Complejos Norte y Sur', trackLabel: 'Lanzadera Vinpearl gratis · Buggy' },
      ko: { label: '북부·남부 단지 내', trackLabel: '빈펄 무료 셔틀 · 타운 버기' },
    },
    lrt_phase_1: {
      en: { label: 'LRT Phase 1 (In progress)', trackLabel: `${formatKm(17.59, 'en', 2)} DT.975 · Trial Oct 2027` },
      zh: { label: '轻轨 LRT 一期（在建）', trackLabel: `DT.975 沿线 ${formatKm(17.59, 'zh', 2)} · 预计 2027 年 10 月试运行` },
      fr: { label: 'LRT Phase 1 (En chantier)', trackLabel: `${formatKm(17.59, 'fr', 2)} DT.975 · Essais oct. 2027` },
      ru: { label: 'ЛРТ Этап 1 (Строится)', trackLabel: `${formatKm(17.59, 'ru', 2)} DT.975 · Запуск 10/2027` },
      es: { label: 'LRT Fase 1 (En obra)', trackLabel: `${formatKm(17.59, 'es', 2)} DT.975 · Pruebas oct. 2027` },
      ko: { label: 'LRT 1단계 (공사 중)', trackLabel: `DT.975 ${formatKm(17.59, 'ko', 2)} · 2027년 10월 시운전 예정` },
    },
    coach_port_shuttle: {
      en: { label: 'Port & Tour Shuttles', trackLabel: 'Synced with Bai Vong ferry schedules' },
      zh: { label: '码头与团队接驳', trackLabel: '衔接白翁港高速船班次' },
      fr: { label: 'Navettes port & groupes', trackLabel: 'Synchronisé avec le port de Bai Vong' },
      ru: { label: 'Шаттлы порта и туры', trackLabel: 'По расписанию паромов Байвонг' },
      es: { label: 'Lanzaderas de puerto y tours', trackLabel: 'Según horarios de ferris en Bai Vong' },
      ko: { label: '항구·단체 셔틀', trackLabel: '바이봉항 고속선 시간 연동' },
    },
    moto_scenic: {
      en: { label: 'Flexible Self-Drive Loop', trackLabel: 'Duong Dong / Airport delivery · Small village roads' },
      zh: { label: '机动自由骑行线', trackLabel: '阳东/机场交车 · 渔村支路注意路况' },
      fr: { label: 'Boucle autonome flexible', trackLabel: 'Livraison Duong Dong / Aéroport' },
      ru: { label: 'Свободный маршрут', trackLabel: 'Подача в Зыонгдонг / аэропорт' },
      es: { label: 'Ruta libre flexible', trackLabel: 'Entrega en Duong Dong / Aeropuerto' },
      ko: { label: '자유 주행 코스', trackLabel: '즈엉동·공항 배달 · 어촌 소로 유의' },
    },
    car_highway: {
      en: { label: 'Cross-Island Paved Axes', trackLabel: 'DT.973 · DT.975 · DT.47 · Self-drive or driver' },
      zh: { label: '全岛柏油主干道', trackLabel: 'DT.973 · DT.975 · DT.47 · 自驾或配司机' },
      fr: { label: 'Axes asphaltés principaux', trackLabel: 'DT.973 · DT.975 · DT.47 · Avec/sans chauffeur' },
      ru: { label: 'Асфальтированные трассы', trackLabel: 'DT.973 · DT.975 · DT.47 · Авто или с водителем' },
      es: { label: 'Ejes asfaltados principales', trackLabel: 'DT.973 · DT.975 · DT.47 · Con/sin conductor' },
      ko: { label: '전 지역 포장 간선도로', trackLabel: 'DT.973 · DT.975 · DT.47 · 렌트/기사 포함' },
    },
    sea_and_cable: {
      en: { label: '3-Wire Cable Car & Speedboat', trackLabel: 'Anh Duong ⇄ Hon Thom · An Thoi Port → Islets' },
      zh: { label: '三索跨海缆车与快艇', trackLabel: '阳光站 ⇄ 香岛 · 安泰港 → 南部群岛' },
      fr: { label: 'Téléphérique & Hors-bord', trackLabel: 'Anh Duong ⇄ Hon Thom · Port An Thoi → Îlots' },
      ru: { label: 'Канатная дорога и катера', trackLabel: 'Аньзыонг ⇄ Хонтхом · Антхой → Острова' },
      es: { label: 'Teleférico y lanchas', trackLabel: 'Anh Duong ⇄ Hon Thom · Puerto An Thoi → Islotes' },
      ko: { label: '3선 케이블카 & 스피드보트', trackLabel: '아인즈엉역 ⇄ 혼톰 · 안터이항 → 부속섬' },
    },
  };
  return map[variantId]?.[lang] || {
    label: stripVietnameseDiacritics(fallbackLabel),
    trackLabel: stripVietnameseDiacritics(fallbackTrack),
  };
}

const STOP_BAR_LABELS: Record<Language, { stop: string; viewDest: string; lrtBanner: string; pause: string; play: string }> = {
  vi: {
    stop: 'Điểm dừng',
    viewDest: 'Xem điểm đến →',
    lrtBanner: 'MÔ PHỎNG TUYẾN · ĐANG XÂY DỰNG (DỰ KIẾN 10/2027)',
    pause: 'Tạm dừng chuyển động',
    play: 'Tiếp tục chuyển động',
  },
  en: {
    stop: 'Stop',
    viewDest: 'View destination →',
    lrtBanner: 'ROUTE SIMULATION · UNDER CONSTRUCTION (EST. OCT 2027)',
    pause: 'Pause animation',
    play: 'Play animation',
  },
  zh: {
    stop: '站点',
    viewDest: '查看景点 →',
    lrtBanner: '线路模拟 · 建设中（预计 2027 年 10 月）',
    pause: '暂停动画',
    play: '继续动画',
  },
  fr: {
    stop: 'Arrêt',
    viewDest: 'Voir le site →',
    lrtBanner: 'SIMULATION · EN CONSTRUCTION (OCT. 2027)',
    pause: 'Mettre en pause',
    play: 'Reprendre',
  },
  ru: {
    stop: 'Остановка',
    viewDest: 'Подробнее →',
    lrtBanner: 'СИМУЛЯЦИЯ · СТРОИТСЯ (ОКТ. 2027)',
    pause: 'Пауза',
    play: 'Воспроизвести',
  },
  es: {
    stop: 'Parada',
    viewDest: 'Ver destino →',
    lrtBanner: 'SIMULACIÓN · EN CONSTRUCCIÓN (OCT. 2027)',
    pause: 'Pausar',
    play: 'Reanudar',
  },
  ko: {
    stop: '정류장',
    viewDest: '명소 보기 →',
    lrtBanner: '노선 시뮬레이션 · 공사 중 (2027년 10월 예정)',
    pause: '애니메이션 일시정지',
    play: '재생',
  },
};

export const TransportModeVehicleModel: React.FC<TransportModeVehicleModelProps> = ({
  mode,
  compact = true,
  onSelectDestinationId,
}) => {
  const { lang } = useI18n();
  const uid = useId().replace(/:/g, '');
  const variants = useMemo(() => getVariantsForGroup(mode.group), [mode.group]);
  const [variantIdx, setVariantIdx] = useState(0);
  const [selectedStopIdx, setSelectedStopIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const variant = variants[variantIdx] || variants[0];
  const activeStop = variant.stops[selectedStopIdx] || variant.stops[0];
  const variantMeta = getLocalizedVariantMeta(variant.id, lang, variant.label, variant.trackLabel);
  const uiText = STOP_BAR_LABELS[lang];
  const primaryPathId = `path-${uid}-${variant.id}`;
  const cablePathId = `cable-${uid}-${variant.id}`;

  const isSea = mode.group === 'boat_ferry';
  const isLrt = mode.group === 'lrt';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      {/* Model Header Bar */}
      <div className="px-3.5 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {variants.length > 1 ? (
            variants.map((v, i) => {
              const meta = getLocalizedVariantMeta(v.id, lang, v.label, v.trackLabel);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setVariantIdx(i);
                    setSelectedStopIdx(0);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    i === variantIdx
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })
          ) : (
            <span className="text-[11px] font-semibold text-slate-700">{variantMeta.label}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono-data text-slate-500 hidden sm:inline">
            {variantMeta.trackLabel}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPlaying((p) => !p);
            }}
            aria-label={isPlaying ? uiText.pause : uiText.play}
            title={isPlaying ? uiText.pause : uiText.play}
            className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Animated SVG Diorama */}
      <div className="relative">
        <svg
          viewBox="0 0 540 162"
          className={`w-full ${compact ? 'h-[158px]' : 'h-[210px]'} block select-none`}
        >
          <defs>
            <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isSea ? '#E0F2FE' : '#F4F8FB'} />
              <stop offset="100%" stopColor={isSea ? '#BAE6FD' : '#EDF2F7'} />
            </linearGradient>
          </defs>

          {/* Sky / Horizon backdrop */}
          <rect width="540" height="162" fill={`url(#sky-${uid})`} />

          {/* Phu Quoc distant hills silhouette */}
          <path
            d="M0,104 Q70,72 155,88 Q240,62 340,86 Q430,68 540,94 L540,162 L0,162 Z"
            fill={isSea ? '#D1FAE5' : '#E2ECE3'}
            fillOpacity={isSea ? 0.55 : 0.75}
          />

          {/* Land or Sea Floor */}
          {isSea ? (
            <>
              {/* Turquoise sea plane */}
              <rect x="0" y="96" width="540" height="66" fill="#38BDF8" fillOpacity="0.22" />
              {/* Gentle animated wave lines */}
              <path
                d="M10,110 Q40,106 70,110 T130,110 T190,110 T250,110 T310,110 T370,110 T430,110 T490,110"
                fill="none"
                stroke="#0284C7"
                strokeOpacity="0.25"
                strokeWidth="1.2"
              />
              <path
                d="M25,126 Q55,122 85,126 T145,126 T205,126 T265,126 T325,126 T385,126 T445,126 T505,126"
                fill="none"
                stroke="#0284C7"
                strokeOpacity="0.2"
                strokeWidth="1"
              />

              {/* Sunset Town Station Tower + Hon Thom Cable Car Pylons */}
              <rect x="44" y="54" width="16" height="44" rx="2" fill="#E1674C" fillOpacity="0.85" />
              <rect x="150" y="48" width="5" height="52" fill="#475569" />
              <rect x="248" y="58" width="16" height="40" rx="2" fill="#42AE85" fillOpacity="0.85" />

              {/* Cable car catenary wire */}
              {variant.secondaryPathD && (
                <>
                  <path
                    id={cablePathId}
                    d={variant.secondaryPathD}
                    fill="none"
                    stroke="#E1674C"
                    strokeWidth="2.2"
                  />
                  {/* Moving Gondola Cabin */}
                  {isPlaying ? (
                    <g>
                      <animateMotion dur="6.5s" repeatCount="indefinite">
                        <mpath href={`#${cablePathId}`} />
                      </animateMotion>
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#334155" strokeWidth="1.2" />
                      <rect
                        x="-7"
                        y="7"
                        width="14"
                        height="9"
                        rx="2"
                        fill="#E1674C"
                        stroke="#FFFFFF"
                        strokeWidth="1"
                      />
                    </g>
                  ) : (
                    <g transform="translate(155, 53)">
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#334155" strokeWidth="1.2" />
                      <rect
                        x="-7"
                        y="7"
                        width="14"
                        height="9"
                        rx="2"
                        fill="#E1674C"
                        stroke="#FFFFFF"
                        strokeWidth="1"
                      />
                    </g>
                  )}
                </>
              )}
            </>
          ) : isLrt ? (
            <>
              {/* Ground strip below viaduct */}
              <rect x="0" y="106" width="540" height="56" fill="#E2E8F0" fillOpacity="0.65" />
              {/* Elevated LRT viaduct piers along DT.975 */}
              {[68, 138, 208, 278, 348, 418, 478].map((px) => (
                <g key={px}>
                  <rect x={px - 3} y="75" width="6" height="33" fill="#94A3B8" />
                  <rect x={px - 7} y="74" width="14" height="4" rx="1" fill="#64748B" />
                </g>
              ))}
              {/* Subtle construction crane silhouette */}
              <g transform="translate(278, 34)" opacity="0.55">
                <line x1="0" y1="0" x2="0" y2="38" stroke="#7E22CE" strokeWidth="2" />
                <line x1="-18" y1="4" x2="36" y2="4" stroke="#7E22CE" strokeWidth="2" />
                <line x1="26" y1="4" x2="26" y2="18" stroke="#7E22CE" strokeWidth="1" strokeDasharray="2 1" />
              </g>
              <text x="16" y="22" fontSize="9.5" fontWeight="700" fill="#7E22CE">
                {uiText.lrtBanner}
              </text>
            </>
          ) : (
            <>
              {/* Island coastal turf */}
              <rect x="0" y="104" width="540" height="58" fill="#E8F0E5" />
              {/* Coconut palm silhouettes along Phú Quốc roads */}
              {[86, 210, 326, 444].map((tx, idx) => (
                <g key={tx} transform={`translate(${tx}, ${idx % 2 === 0 ? 78 : 82})`} opacity="0.6">
                  <path d="M0,26 Q2,12 0,0" stroke="#65A383" strokeWidth="2" fill="none" />
                  <path d="M0,0 Q-8,-3 -11,3 M0,0 Q8,-4 11,2 M0,0 Q-5,-8 -1,-10 M0,0 Q6,-8 8,-4" stroke="#42AE85" strokeWidth="1.5" fill="none" />
                </g>
              ))}
            </>
          )}

          {/* Primary Route Track / Road / Sea Wake Path */}
          <path
            d={variant.pathD}
            fill="none"
            stroke={isSea ? '#0284C7' : isLrt ? '#C084FC' : '#CBD5E1'}
            strokeWidth={isSea ? 4 : isLrt ? 8 : 13}
            strokeLinecap="round"
            strokeDasharray={isSea ? '6 5' : undefined}
          />
          <path
            id={primaryPathId}
            d={variant.pathD}
            fill="none"
            stroke={mode.color}
            strokeWidth={isSea ? 2.2 : isLrt ? 3.5 : 3}
            strokeDasharray={isLrt || isSea ? '8 5' : '6 6'}
            strokeOpacity={isLrt ? 0.95 : 0.7}
            strokeLinecap="round"
          />

          {/* Moving Primary Vehicle(s) or Static Paused Vehicle */}
          {isPlaying ? (
            <>
              <g>
                <animateMotion
                  dur={mode.group === 'lrt' ? '5s' : mode.group === 'motorbike' ? '6s' : '7.5s'}
                  repeatCount="indefinite"
                  rotate="auto"
                >
                  <mpath href={`#${primaryPathId}`} />
                </animateMotion>
                <VehicleSprite group={mode.group} color={mode.color} />
              </g>

              {(mode.group === 'bus' || mode.group === 'taxi' || mode.group === 'electric_car') && (
                <g>
                  <animateMotion dur="7.5s" begin="-3.75s" repeatCount="indefinite" rotate="auto">
                    <mpath href={`#${primaryPathId}`} />
                  </animateMotion>
                  <VehicleSprite group={mode.group} color={mode.color} />
                </g>
              )}
            </>
          ) : (
            <g transform={`translate(${activeStop.x}, ${activeStop.y})`}>
              <VehicleSprite group={mode.group} color={mode.color} />
            </g>
          )}

          {/* Clickable Stop & Destination Pins */}
          {variant.stops.map((st, idx) => {
            const isSelected = idx === selectedStopIdx;
            return (
              <g
                key={st.id}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedStopIdx(idx);
                }}
              >
                {/* Vertical stem down from stop */}
                <line
                  x1={st.x}
                  y1={st.y}
                  x2={st.x}
                  y2={st.y + 18}
                  stroke={isSelected ? '#0F172A' : '#94A3B8'}
                  strokeWidth={isSelected ? 1.5 : 1}
                />

                {isSelected && (
                  <circle cx={st.x} cy={st.y} r="11" fill={mode.color} fillOpacity="0.25" />
                )}

                <circle
                  cx={st.x}
                  cy={st.y}
                  r={st.isHub ? 6.2 : 5}
                  fill={isSelected ? mode.color : '#FFFFFF'}
                  stroke={st.isConstruction ? '#AB69CE' : mode.color}
                  strokeWidth="2.2"
                  strokeDasharray={st.isConstruction ? '2.5 1.5' : undefined}
                />

                {/* Stop label below */}
                <text
                  x={st.x}
                  y={st.y + 29}
                  textAnchor={idx === 0 ? 'start' : idx === variant.stops.length - 1 ? 'end' : 'middle'}
                  fontSize="9.8"
                  fontWeight={isSelected ? '700' : '600'}
                  fill={isSelected ? '#0F172A' : '#475569'}
                >
                  {getLocalizedStopCopy(st.id, lang, {
                    shortLabel: st.shortLabel,
                    label: st.label,
                    note: st.note,
                  }).shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Stop / Destination Info Bar */}
      {(() => {
        const stopCopy = getLocalizedStopCopy(activeStop.id, lang, {
          shortLabel: activeStop.shortLabel,
          label: activeStop.label,
          note: activeStop.note,
        });
        return (
          <div className="px-3.5 py-2.5 bg-white border-t border-slate-200 flex items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: mode.color }} />
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 truncate">
                  {uiText.stop} {selectedStopIdx + 1}/{variant.stops.length}: {stopCopy.label}
                </div>
                <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  {stopCopy.note}
                </div>
              </div>
            </div>

            {activeStop.destinationId && onSelectDestinationId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectDestinationId(activeStop.destinationId!);
                }}
                className="text-[11px] font-semibold text-[#E1674C] hover:underline shrink-0 cursor-pointer whitespace-nowrap"
              >
                {uiText.viewDest}
              </button>
            )}
          </div>
        );
      })()}
    </div>
  );
};
