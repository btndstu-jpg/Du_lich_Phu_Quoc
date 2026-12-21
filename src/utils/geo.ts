import type { Destination, TransitRoute, TransitStop } from '@/src/types/travel';

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateRoadDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  isMaritime = false
): number {
  const straight = haversineKm(lat1, lon1, lat2, lon2);
  return Number((straight * (isMaritime ? 1.15 : 1.28)).toFixed(1));
}

export function findNearbyDestinations(
  target: Destination,
  all: Destination[],
  limit = 4
): { destination: Destination; distanceKm: number }[] {
  if (target.latitude == null || target.longitude == null) return [];
  return all
    .filter((d) => d.id !== target.id && d.latitude != null && d.longitude != null)
    .map((d) => ({
      destination: d,
      distanceKm: estimateRoadDistanceKm(
        target.latitude!,
        target.longitude!,
        d.latitude!,
        d.longitude!,
        d.region === 'an_thoi' || target.region === 'an_thoi'
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export interface TransitRecommendationItem {
  modeId: string;
  group: 'bus' | 'taxi' | 'electric_car' | 'lrt' | 'coach' | 'motorbike' | 'self_drive_car' | 'boat_ferry';
  modeName: string;
  badge: string;
  color: string;
  availableNow: boolean;
  routeNames: string[];
  nearestStopName: string | null;
  distanceKm: number | null;
  estimatedMinutes: number;
  travelTimeNote: string;
  costEstimate: string;
  shortCostLabel: string;
  transfers: number;
  guidance: string;
}

export function recommendTransit(
  origin: { name: string; lat: number; lon: number; stopId?: string },
  destination: Destination,
  stops: TransitStop[],
  routes: TransitRoute[]
): TransitRecommendationItem[] {
  if (destination.latitude == null || destination.longitude == null) {
    return [];
  }

  const isIslandHopping = destination.region === 'an_thoi';
  const roadDist = estimateRoadDistanceKm(
    origin.lat,
    origin.lon,
    destination.latitude,
    destination.longitude,
    isIslandHopping
  );

  const items: TransitRecommendationItem[] = [];

  // 1. Check real operating VinBus coverage near origin and destination
  const operatingBusStops = stops.filter(
    (s) => s.operational_status === 'operating' && (s.type === 'bus_stop' || s.type === 'bus_station' || s.type === 'airport' || s.type === 'port')
  );

  const stopsNearOrigin = operatingBusStops
    .map((s) => ({ stop: s, dist: haversineKm(origin.lat, origin.lon, s.latitude, s.longitude) }))
    .filter((x) => x.dist <= 3.0)
    .sort((a, b) => a.dist - b.dist);

  const stopsNearDest = operatingBusStops
    .map((s) => ({ stop: s, dist: haversineKm(destination.latitude!, destination.longitude!, s.latitude, s.longitude) }))
    .filter((x) => x.dist <= 3.0)
    .sort((a, b) => a.dist - b.dist);

  const operatingBusRoutes = routes.filter((r) => r.type === 'bus' && r.operational_status === 'operating');

  const directRoutes = operatingBusRoutes.filter((r) => {
    const hasOrigin = stopsNearOrigin.some((o) => r.stop_ids.includes(o.stop.id));
    const hasDest = stopsNearDest.some((d) => r.stop_ids.includes(d.stop.id));
    return hasOrigin && hasDest;
  });

  if (directRoutes.length > 0 && stopsNearDest.length > 0) {
    const bestStop = stopsNearDest[0];
    const isInternalFree = directRoutes.every((r) => r.id === 'route_vinpearl_internal');
    const busMinutes = Math.max(15, Math.round((roadDist / 24) * 60) + 6);
    items.push({
      modeId: 'trans_vinbus',
      group: 'bus',
      modeName: 'Xe buýt điện VinBus',
      badge: 'Đang vận hành · Tiết kiệm',
      color: '#42AE85',
      availableNow: true,
      routeNames: directRoutes.map((r) => r.code),
      nearestStopName: `${bestStop.stop.name} (cách điểm đến ~${bestStop.dist.toFixed(1)} km)`,
      distanceKm: roadDist,
      estimatedMinutes: busMinutes,
      travelTimeNote: roadDist < 8 ? 'Khoảng 15 – 25 phút (tùy điểm dừng)' : `Khoảng ${Math.max(25, busMinutes - 8)} – ${busMinutes + 10} phút (tùy lưu lượng & trạm)`,
      costEstimate: isInternalFree ? 'Miễn phí (nội khu Vinpearl)' : '50.000 VNĐ/lượt (tham khảo VinBus)',
      shortCostLabel: isInternalFree ? 'Miễn phí' : '50.000đ/lượt',
      transfers: 0,
      guidance: `Bắt tuyến ${directRoutes.map((r) => r.code).join(' hoặc ')} từ khu vực ${stopsNearOrigin[0].stop.name} và xuống tại ${bestStop.stop.name}.`,
    });
  } else if (stopsNearOrigin.length > 0 && stopsNearDest.length > 0) {
    // Check 1 transfer via Cho Dem Duong Dong or Grand World
    const originRouteIds = new Set(stopsNearOrigin.flatMap((o) => o.stop.route_ids));
    const destRouteIds = new Set(stopsNearDest.flatMap((d) => d.stop.route_ids));
    const originBus = operatingBusRoutes.filter((r) => originRouteIds.has(r.id));
    const destBus = operatingBusRoutes.filter((r) => destRouteIds.has(r.id));

    if (originBus.length > 0 && destBus.length > 0) {
      const transferBusMin = Math.max(28, Math.round((roadDist / 22) * 60) + 18);
      items.push({
        modeId: 'trans_vinbus',
        group: 'bus',
        modeName: 'Xe buýt điện VinBus (nối chuyến)',
        badge: 'Đang vận hành · 1 lần chuyển tuyến',
        color: '#42AE85',
        availableNow: true,
        routeNames: [`${originBus[0].code} → ${destBus[0].code}`],
        nearestStopName: stopsNearDest[0].stop.name,
        distanceKm: roadDist,
        estimatedMinutes: transferBusMin,
        travelTimeNote: `Khoảng ${transferBusMin} phút (phụ thuộc giờ nối chuyến trên app VinBus)`,
        costEstimate:
          destBus[0].id === 'route_vinpearl_internal'
            ? '50.000 VNĐ/lượt + Miễn phí nội khu Vinpearl'
            : 'Thông tin giá vé nối chặng đang cập nhật (~50.000 – 100.000 VNĐ)',
        shortCostLabel:
          destBus[0].id === 'route_vinpearl_internal' ? '50.000đ' : '50k – 100k',
        transfers: 1,
        guidance: `Đi ${originBus[0].code} tới điểm trung chuyển (Dương Đông hoặc Bãi đỗ xe T2 Grand World) rồi chuyển sang ${destBus[0].code}.`,
      });
    }
  }

  // 2. Boat / Cable Car if An Thoi Islands or Hon Thom
  if (destination.id === 'dest_hon_thom') {
    const cableMinutes = Math.max(28, Math.round((roadDist / 38) * 60) + 20);
    items.push({
      modeId: 'trans_boat_ferry',
      group: 'boat_ferry',
      modeName: 'Taxi/Xe tới Ga Ánh Dương + Cáp treo Hòn Thơm',
      badge: 'Bắt buộc vượt biển',
      color: '#E1674C',
      availableNow: true,
      routeNames: ['Cáp treo Hòn Thơm (Ga Ánh Dương → Hòn Thơm)'],
      nearestStopName: 'Ga Ánh Dương – Thị trấn Hoàng Hôn (An Thới)',
      distanceKm: roadDist,
      estimatedMinutes: cableMinutes,
      travelTimeNote: `Khoảng ${cableMinutes} phút (đường bộ tới An Thới + ~15–20 phút cáp treo)`,
      costEstimate: 'Giá vé cáp treo đang cập nhật theo mùa + cước taxi tới Ga Ánh Dương',
      shortCostLabel: 'Vé cáp + taxi',
      transfers: 1,
      guidance: 'Di chuyển bằng taxi/ô-tô tới Ga Ánh Dương tại Sunset Town, sau đó đi cáp treo 3 dây vượt biển sang Hòn Thơm.',
    });
  } else if (destination.id === 'dest_an_thoi_islands') {
    const canoMinutes = Math.max(45, Math.round((roadDist / 38) * 60) + 35);
    items.push({
      modeId: 'trans_boat_ferry',
      group: 'boat_ferry',
      modeName: 'Taxi/Xe tới Cảng An Thới + Cano cao tốc',
      badge: 'Bắt buộc ra đảo',
      color: '#24A4D3',
      availableNow: true,
      routeNames: ['Tuyến cano Cảng An Thới ↔ Cụm đảo nhỏ'],
      nearestStopName: 'Cảng An Thới (Nam đảo)',
      distanceKm: roadDist,
      estimatedMinutes: canoMinutes,
      travelTimeNote: `Khoảng ${canoMinutes} phút+ (phụ thuộc lịch ghép tour cano & sóng gió)`,
      costEstimate: 'Chi phí thuê cano hoặc tour ghép đang cập nhật theo mùa',
      shortCostLabel: 'Theo gói cano',
      transfers: 1,
      guidance: 'Di chuyển xuống Cảng An Thới trước 09:00 để lên cano du lịch hoặc tàu tham quan cụm đảo.',
    });
  }

  // 3. Electric Taxi (always available on main island road network)
  if (!isIslandHopping) {
    const estimatedLow = Math.round((10 + Math.max(0, roadDist - 0.6) * 15) * 0.95) * 1000;
    const estimatedHigh = Math.round((10 + Math.max(0, roadDist - 0.6) * 17) * 1.08) * 1000;
    const estMinutes = Math.max(8, Math.round((roadDist / 40) * 60));

    items.push({
      modeId: 'trans_taxi',
      group: 'taxi',
      modeName: 'Taxi điện (Xanh SM) / Taxi truyền thống',
      badge: 'Linh hoạt · Đón tận nơi',
      color: '#24A4D3',
      availableNow: true,
      routeNames: ['Đi thẳng theo trục đường bộ ngắn nhất'],
      nearestStopName: `Đón trực tiếp tại ${origin.name}`,
      distanceKm: roadDist,
      estimatedMinutes: estMinutes,
      travelTimeNote: `Khoảng ${estMinutes} – ${estMinutes + 8} phút (tham khảo)`,
      costEstimate: `Khoảng ${estimatedLow.toLocaleString('vi-VN')} – ${estimatedHigh.toLocaleString('vi-VN')} VNĐ (tính tham khảo theo bảng giá Xanh SM VF5/e34)`,
      shortCostLabel: `~${Math.round(estimatedLow / 1000)}k–${Math.round(estimatedHigh / 1000)}k`,
      transfers: 0,
      guidance:
        roadDist > 22
          ? 'Quãng đường khá xa, phù hợp nhóm 3–4 người chia chi phí hoặc đặt xe khứ hồi theo gói.'
          : 'Phù hợp nếu mang hành lý hoặc đi cùng gia đình, người lớn tuổi.',
    });
  }

  // 4. Motorbike Rental (main island road network)
  if (!isIslandHopping) {
    const motoMinutes = Math.max(10, Math.round((roadDist / 34) * 60));
    items.push({
      modeId: 'trans_motorbike',
      group: 'motorbike',
      modeName: 'Thuê xe máy tự lái',
      badge: 'Chủ động · Tiết kiệm',
      color: '#E1674C',
      availableNow: true,
      routeNames: ['Tự chọn cung đường ven biển hoặc trục ĐT.973 / ĐT.975'],
      nearestStopName: 'Nhận xe tại Dương Đông hoặc khách sạn',
      distanceKm: roadDist,
      estimatedMinutes: motoMinutes,
      travelTimeNote: roadDist > 25 ? `Khoảng ${motoMinutes} phút (quãng đường dài, nên chia chặng nghỉ)` : `Khoảng ${motoMinutes} phút di chuyển`,
      costEstimate: 'Thông tin giá thuê xe máy theo ngày đang cập nhật tùy dòng xe & cửa hàng',
      shortCostLabel: 'Thuê theo ngày',
      transfers: 0,
      guidance:
        destination.id === 'dest_rach_vem'
          ? 'Đoạn cuối vào Rạch Vẹm có đường đất nhỏ, cần chạy chậm và quan sát kỹ.'
          : 'Đường nhựa chính thuận tiện, lưu ý mang bằng lái hợp lệ và đội mũ bảo hiểm.',
    });
  }

  // 5. Self-drive Car / Private Driver (main island road network)
  if (!isIslandHopping) {
    const carMinutes = Math.max(8, Math.round((roadDist / 43) * 60));
    items.push({
      modeId: 'trans_self_drive_car',
      group: 'self_drive_car',
      modeName: 'Ô-tô tự lái / Xe có tài xế riêng',
      badge: 'Êm ái · Gia đình & nhóm',
      color: '#0EA5E9',
      availableNow: true,
      routeNames: ['Trục đường nhựa chính ĐT.973 / ĐT.975 / ĐT.47'],
      nearestStopName: 'Giao xe hoặc đón tại Sân bay / khách sạn',
      distanceKm: roadDist,
      estimatedMinutes: carMinutes,
      travelTimeNote: `Khoảng ${carMinutes} – ${carMinutes + 7} phút (di chuyển êm, ít dừng)`,
      costEstimate: 'Thông tin giá thuê ô-tô theo ngày/chuyến đang cập nhật tùy dòng xe',
      shortCostLabel: 'Thuê theo ngày/chuyến',
      transfers: 0,
      guidance:
        'Che nắng mưa tốt, chứa nhiều hành lý và rất hợp khi ghép nhiều điểm trong ngày.',
    });
  }

  // 6. LRT Future Corridor note if origin/dest is on Airport <-> South Island axis
  const isSouthAxis =
    (origin.stopId === 'stop_airport' || origin.lat > 10.15) &&
    (destination.region === 'south' || destination.region === 'an_thoi');
  if (isSouthAxis) {
    items.push({
      modeId: 'trans_lrt',
      group: 'lrt',
      modeName: 'Đường sắt đô thị nhẹ LRT (Đoạn 1)',
      badge: 'Đang xây dựng · Dự kiến 10/2027',
      color: '#AB69CE',
      availableNow: false,
      routeNames: ['LRT Đoạn 1 dọc trục ĐT.975 (chưa khai thác)'],
      nearestStopName: 'Ga LRT Sân bay ↔ Ga LRT Đại lộ APEC (đang thi công)',
      distanceKm: 17.6,
      estimatedMinutes: 20,
      travelTimeNote: 'Dự kiến ~20 phút khi đi vào vận hành (tốc độ thiết kế 70–100 km/h)',
      costEstimate: 'Chưa công bố giá vé — tuyến đang thi công phục vụ APEC 2027',
      shortCostLabel: 'Chưa công bố',
      transfers: 0,
      guidance: 'Tuyến này hiện ĐANG XÂY DỰNG và chưa phục vụ hành khách. Vui lòng sử dụng Taxi hoặc Ô-tô cho chuyến đi hiện tại.',
    });
  }

  return items;
}
