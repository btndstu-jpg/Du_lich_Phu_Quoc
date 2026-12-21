// Shared geo-calibrated Phu Quoc coastline, satellite islands, mountain ridges,
// and major road corridors derived from real island coordinates.

export const PQ_SVG_W = 760;
export const PQ_SVG_H = 940;

export function projectPqGeo(lat: number, lon: number): [number, number] {
  const x = 165 + (lon - 103.805) * 1480;
  const y = 50 + (10.465 - lat) * 1500;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

/** Smooth Catmull-Rom-inspired quadratic path through geographic coordinates */
export function geoCoordsToPath(coords: [number, number][], close = false): string {
  if (coords.length === 0) return '';
  const pts = coords.map(([lat, lon]) => projectPqGeo(lat, lon));
  if (pts.length < 3) {
    return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ') + (close ? ' Z' : '');
  }
  const cmds: string[] = [`M${pts[0][0]},${pts[0][1]}`];
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i][0] + pts[i + 1][0]) / 2;
    const midY = (pts[i][1] + pts[i + 1][1]) / 2;
    cmds.push(`Q${pts[i][0]},${pts[i][1]} ${midX.toFixed(1)},${midY.toFixed(1)}`);
  }
  const last = pts[pts.length - 1];
  cmds.push(`L${last[0]},${last[1]}`);
  if (close) cmds.push('Z');
  return cmds.join(' ');
}

export const PHU_QUOC_MAINLAND_GEO: [number, number][] = [
  [10.376, 103.838], // Mũi Gành Dầu
  [10.386, 103.854],
  [10.381, 103.879],
  [10.372, 103.902],
  [10.373, 103.93], // Vịnh Rạch Vẹm
  [10.391, 103.949],
  [10.422, 103.952],
  [10.443, 103.963], // Mũi Trâu Nằm
  [10.431, 103.989],
  [10.402, 104.011],
  [10.369, 104.039], // Bãi Thơm
  [10.335, 104.059], // Mũi Đá Chồng
  [10.304, 104.048],
  [10.268, 104.047], // Cây Sao
  [10.231, 104.05],
  [10.194, 104.051],
  [10.181, 104.047], // Hàm Ninh
  [10.165, 104.049], // Cảng Bãi Vòng
  [10.143, 104.039],
  [10.119, 104.044],
  [10.095, 104.043], // Chùa Hộ Quốc
  [10.072, 104.039],
  [10.056, 104.035], // Bãi Sao
  [10.044, 104.038], // Mũi Hạnh
  [10.034, 104.031], // Bãi Khem
  [10.015, 104.036], // Mũi Ông Đội
  [10.002, 104.022],
  [10.004, 104.013], // Cảng An Thới
  [10.008, 104.003], // Sunset Town
  [10.024, 103.998],
  [10.058, 103.992],
  [10.096, 103.984], // Bãi Trường Nam
  [10.132, 103.976], // Bãi Trường Trung tâm
  [10.172, 103.968],
  [10.214, 103.958], // Cửa sông Dương Đông
  [10.218, 103.955], // Dinh Cậu
  [10.244, 103.949],
  [10.274, 103.926], // Bãi Ông Lang
  [10.294, 103.914], // Cửa Cạn
  [10.313, 103.878], // Bãi Dài Nam
  [10.331, 103.854], // Grand World / Bãi Dài
  [10.351, 103.846],
  [10.366, 103.841],
];

export const PQ_SECONDARY_ISLANDS: { name: string; coords: [number, number][] }[] = [
  {
    name: 'Hòn Đồi Mồi',
    coords: [
      [10.326, 103.838],
      [10.329, 103.843],
      [10.323, 103.844],
      [10.321, 103.839],
    ],
  },
  {
    name: 'Hòn Dừa',
    coords: [
      [9.991, 104.011],
      [9.993, 104.02],
      [9.984, 104.021],
      [9.983, 104.012],
    ],
  },
  {
    name: 'Hòn Rỏi',
    coords: [
      [9.982, 103.998],
      [9.984, 104.006],
      [9.975, 104.005],
      [9.976, 103.996],
    ],
  },
  {
    name: 'Hòn Thơm',
    coords: [
      [9.969, 104.012],
      [9.964, 104.028],
      [9.951, 104.031],
      [9.941, 104.021],
      [9.943, 104.009],
      [9.958, 104.006],
    ],
  },
  {
    name: 'Hòn Móng Tay',
    coords: [
      [9.927, 104.002],
      [9.928, 104.009],
      [9.921, 104.008],
      [9.922, 104.001],
    ],
  },
  {
    name: 'Hòn Gầm Ghì',
    coords: [
      [9.914, 104.024],
      [9.916, 104.031],
      [9.908, 104.03],
      [9.909, 104.023],
    ],
  },
  {
    name: 'Hòn Mây Rút',
    coords: [
      [9.904, 104.009],
      [9.906, 104.018],
      [9.898, 104.017],
      [9.899, 104.008],
    ],
  },
];

export const PQ_MOUNTAIN_RIDGES: [number, number][][] = [
  [
    [10.382, 103.962],
    [10.398, 103.988],
    [10.365, 104.012],
    [10.328, 103.992],
    [10.342, 103.952],
    [10.382, 103.962],
  ],
  [
    [10.371, 103.972],
    [10.381, 103.989],
    [10.354, 103.997],
    [10.351, 103.971],
    [10.371, 103.972],
  ],
  [
    [10.228, 103.998],
    [10.242, 104.025],
    [10.189, 104.032],
    [10.158, 104.014],
    [10.182, 103.993],
    [10.228, 103.998],
  ],
];

export const PQ_ROAD_CORRIDORS: { name: string; coords: [number, number][] }[] = [
  {
    name: 'ĐT.973',
    coords: [
      [10.2145, 103.9606],
      [10.2738, 103.9382],
      [10.3055, 103.9022],
      [10.3304, 103.8562],
      [10.3746, 103.8414],
    ],
  },
  {
    name: 'ĐT.975',
    coords: [
      [10.2145, 103.9606],
      [10.1935, 103.9682],
      [10.1716, 103.9912],
      [10.1235, 103.9795],
      [10.055, 104.006],
      [10.0084, 104.0041],
    ],
  },
  {
    name: 'ĐT.47',
    coords: [
      [10.2145, 103.9606],
      [10.1806, 104.0067],
      [10.1816, 104.0471],
      [10.1658, 104.0491],
    ],
  },
  {
    name: 'Đông Nam',
    coords: [
      [10.1658, 104.0491],
      [10.0956, 104.0419],
      [10.0566, 104.0355],
      [10.0432, 104.0177],
      [10.0084, 104.0041],
    ],
  },
];

export const PQ_ZONE_LABELS: { label: string; lat: number; lon: number; align?: 'start' | 'end' | 'middle' }[] = [
  { label: 'Bắc đảo', lat: 10.422, lon: 103.875, align: 'end' },
  { label: 'Dương Đông', lat: 10.215, lon: 103.91, align: 'end' },
  { label: 'Đông đảo', lat: 10.205, lon: 104.088, align: 'start' },
  { label: 'Nam đảo', lat: 10.055, lon: 103.938, align: 'end' },
  { label: 'An Thới', lat: 9.935, lon: 104.058, align: 'start' },
];
