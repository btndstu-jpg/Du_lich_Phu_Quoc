import type { Language } from '@/src/types/travel';

export interface LocalizedStopCopy {
  shortLabel: string;
  label: string;
  note: string;
}

type ForeignLang = Exclude<Language, 'vi'>;

const STOP_COPY: Record<string, Record<ForeignLang, LocalizedStopCopy>> = {
  // Bus 17 & 19
  b_intercon: {
    en: {
      shortLabel: 'Long Beach',
      label: 'InterContinental (Bai Truong)',
      note: 'Route 19 terminus serving the Long Beach resort corridor.',
    },
    zh: {
      shortLabel: '长滩',
      label: '洲际酒店（长滩 Bai Truong）',
      note: '19 号线起点站，覆盖长滩度假酒店集群。',
    },
    fr: {
      shortLabel: 'Long Beach',
      label: 'InterContinental (Bai Truong)',
      note: 'Terminus de la ligne 19 desservant les complexes de Bai Truong.',
    },
    ru: {
      shortLabel: 'Байчыонг',
      label: 'InterContinental (Байчыонг)',
      note: 'Конечная маршрута 19 у курортов пляжа Байчыонг.',
    },
    es: {
      shortLabel: 'Bai Truong',
      label: 'InterContinental (Bai Truong)',
      note: 'Inicio de la línea 19 para los resorts de Bai Truong.',
    },
    ko: {
      shortLabel: '롱비치',
      label: '인터컨티넨탈 (바이쯔엉)',
      note: '19번 노선 기점으로 바이쯔엉 리조트 단지를 경유합니다.',
    },
  },
  b_airport: {
    en: {
      shortLabel: 'PQC Airport',
      label: 'Phu Quoc International Airport',
      note: 'Pickup for Routes 17 & 19 (Route 19: 06:15–23:00; Route 17 follows flights).',
    },
    zh: {
      shortLabel: '富国机场',
      label: '富国国际机场 (PQC)',
      note: '17、19 号线上车点（19 号线 06:15–23:00；17 号线按航班时刻发车）。',
    },
    fr: {
      shortLabel: 'Aéroport PQC',
      label: 'Aéroport international de Phu Quoc',
      note: 'Arrêt des lignes 17 & 19 (19 : 06h15–23h00 ; 17 selon les vols).',
    },
    ru: {
      shortLabel: 'Аэропорт PQC',
      label: 'Международный аэропорт Фукуок',
      note: 'Посадка на маршруты 17 и 19 (19: 06:15–23:00; 17 под рейсы).',
    },
    es: {
      shortLabel: 'Aeropuerto PQC',
      label: 'Aeropuerto Internacional de Phu Quoc',
      note: 'Parada de líneas 17 y 19 (19: 06:15–23:00; 17 según vuelos).',
    },
    ko: {
      shortLabel: '푸꾸옥 공항',
      label: '푸꾸옥 국제공항 (PQC)',
      note: '17·19번 승차 지점 (19번 06:15~23:00, 17번 항공편 연동).',
    },
  },
  b_dd: {
    en: {
      shortLabel: 'Duong Dong',
      label: 'Duong Dong Night Market',
      note: 'Sung Hung Pagoda stop — transfer hub for VinBus Routes 17, 19, and 20.',
    },
    zh: {
      shortLabel: '阳东镇',
      label: '阳东夜市',
      note: '崇兴寺站 — 17、19、20 号三条 VinBus 电动巴士核心换乘站。',
    },
    fr: {
      shortLabel: 'Duong Dong',
      label: 'Marché de nuit de Duong Dong',
      note: 'Arrêt pagode Sung Hung — pôle de correspondance des lignes 17, 19 et 20.',
    },
    ru: {
      shortLabel: 'Зыонгдонг',
      label: 'Ночной рынок Зыонгдонг',
      note: 'Остановка у пагоды Сунгхынг — пересадка между маршрутами 17, 19 и 20.',
    },
    es: {
      shortLabel: 'Duong Dong',
      label: 'Mercado nocturno de Duong Dong',
      note: 'Parada pagoda Sung Hung — enlace de las líneas VinBus 17, 19 y 20.',
    },
    ko: {
      shortLabel: '즈엉동',
      label: '즈엉동 야시장',
      note: '숭흥사 정류장 — 빈버스 17·19·20번 노선 환승 거점.',
    },
  },
  b_ol: {
    en: {
      shortLabel: 'Ong Lang',
      label: 'Ong Lang Junction',
      note: 'Closest bus stop (~1.3 km walk or short ride to Ong Lang Beach).',
    },
    zh: {
      shortLabel: '翁朗',
      label: '翁朗三岔口 (Ong Lang)',
      note: '最近公交站，步行或打车约 1.3 公里可至翁朗海滩。',
    },
    fr: {
      shortLabel: 'Ong Lang',
      label: 'Carrefour d’Ong Lang',
      note: 'Arrêt le plus proche (~1,3 km à pied ou en taxi de la plage).',
    },
    ru: {
      shortLabel: 'Онг-Ланг',
      label: 'Поворот Онг-Ланг',
      note: 'Ближайшая остановка (~1,3 км до пляжа Онг-Ланг).',
    },
    es: {
      shortLabel: 'Ong Lang',
      label: 'Cruce de Ong Lang',
      note: 'Parada más cercana (~1,3 km a pie o en taxi a la playa).',
    },
    ko: {
      shortLabel: '옹랑',
      label: '옹랑 삼거리',
      note: '가장 가까운 정류장으로 옹랑 해변까지 약 1.3km입니다.',
    },
  },
  b_gw: {
    en: {
      shortLabel: 'Grand World',
      label: 'Grand World T2 Parking',
      note: 'Terminus of Routes 17/19/20; switch to the free Vinpearl shuttle.',
    },
    zh: {
      shortLabel: 'Grand World',
      label: 'Grand World T2 停车场',
      note: '17/19/20 号线终点站，可换乘免费接驳车前往 VinWonders 和 Safari。',
    },
    fr: {
      shortLabel: 'Grand World',
      label: 'Parking T2 Grand World',
      note: 'Terminus des lignes 17/19/20 ; navette gratuite vers VinWonders et Safari.',
    },
    ru: {
      shortLabel: 'Grand World',
      label: 'Парковка T2 Grand World',
      note: 'Конечная маршрутов 17/19/20; пересадка на бесплатный шаттл Vinpearl.',
    },
    es: {
      shortLabel: 'Grand World',
      label: 'Aparcamiento T2 Grand World',
      note: 'Final de líneas 17/19/20; enlace gratis hacia VinWonders y Safari.',
    },
    ko: {
      shortLabel: '그랜드월드',
      label: '그랜드 월드 T2 주차장',
      note: '17·19·20번 종점, 빈원더스·사파리행 무료 셔틀로 환승합니다.',
    },
  },

  // Bus 20
  b20_bv: {
    en: {
      shortLabel: 'Bai Vong Port',
      label: 'Bai Vong High-Speed Ferry Port',
      note: 'Route 20 start (05:40–16:10), connecting ferries from Rach Gia & Ha Tien.',
    },
    zh: {
      shortLabel: '白翁港',
      label: '白翁高速船码头',
      note: '20 号线起点（05:40–16:10），衔接来自迪石与河仙的快船。',
    },
    fr: {
      shortLabel: 'Port Bai Vong',
      label: 'Port des ferries de Bai Vong',
      note: 'Départ ligne 20 (05h40–16h10), correspondance Rach Gia et Ha Tien.',
    },
    ru: {
      shortLabel: 'Порт Байвонг',
      label: 'Порт скоростных паромов Байвонг',
      note: 'Старт маршрута 20 (05:40–16:10) для паромов из Ратьзя и Хатьена.',
    },
    es: {
      shortLabel: 'Puerto Bai Vong',
      label: 'Puerto de ferris de Bai Vong',
      note: 'Inicio de línea 20 (05:40–16:10), conecta ferris de Rach Gia y Ha Tien.',
    },
    ko: {
      shortLabel: '바이봉항',
      label: '바이봉 고속선 항구',
      note: '20번 노선 기점(05:40~16:10), 락자·하띠엔발 고속선과 연계.',
    },
  },
  b20_st: {
    en: {
      shortLabel: 'Suoi Tranh',
      label: 'Suoi Tranh Waterfall Area',
      note: 'Direct stop along DT.47 before reaching Duong Dong center.',
    },
    zh: {
      shortLabel: '争泉',
      label: '争泉生态旅游区 (Suoi Tranh)',
      note: '沿 DT.47 省道直达，随后驶向阳东镇中心。',
    },
    fr: {
      shortLabel: 'Suoi Tranh',
      label: 'Cascade de Suoi Tranh',
      note: 'Arrêt direct sur la DT.47 avant d’arriver à Duong Dong.',
    },
    ru: {
      shortLabel: 'Суойчань',
      label: 'Экопарк Суойчань',
      note: 'Прямая остановка на трассе DT.47 по пути в Зыонгдонг.',
    },
    es: {
      shortLabel: 'Suoi Tranh',
      label: 'Cascada Suoi Tranh',
      note: 'Parada directa en la DT.47 antes de llegar a Duong Dong.',
    },
    ko: {
      shortLabel: '수오이짠',
      label: '수오이짠 폭포 관광지',
      note: '즈엉동 시내 진입 전 DT.47 도로에 바로 정차합니다.',
    },
  },
  b20_dd: {
    en: {
      shortLabel: 'Duong Dong',
      label: 'Duong Dong Center',
      note: 'Note: Route 20 heads north and does not serve the South Island.',
    },
    zh: {
      shortLabel: '阳东镇',
      label: '阳东中心区',
      note: '提示：20 号线开往北岛，不经过南岛区域。',
    },
    fr: {
      shortLabel: 'Duong Dong',
      label: 'Centre de Duong Dong',
      note: 'À noter : la ligne 20 dessert le Nord, pas le Sud de l’île.',
    },
    ru: {
      shortLabel: 'Зыонгдонг',
      label: 'Центр Зыонгдонга',
      note: 'Важно: маршрут 20 идёт на север и не заходит на юг острова.',
    },
    es: {
      shortLabel: 'Duong Dong',
      label: 'Centro de Duong Dong',
      note: 'Nota: la línea 20 va hacia el norte, no al sur de la isla.',
    },
    ko: {
      shortLabel: '즈엉동',
      label: '즈엉동 중심가',
      note: '참고: 20번 노선은 북부로 운행하며 남부 지역에는 가지 않습니다.',
    },
  },
  b20_gw: {
    en: {
      shortLabel: 'Grand World',
      label: 'Grand World T2',
      note: 'Transfer to the free Vinpearl electric internal shuttle.',
    },
    zh: {
      shortLabel: 'Grand World',
      label: 'Grand World T2 站',
      note: '可免费换乘珍珠景区电动接驳巴士。',
    },
    fr: {
      shortLabel: 'Grand World',
      label: 'Grand World T2',
      note: 'Correspondance gratuite avec la navette électrique Vinpearl.',
    },
    ru: {
      shortLabel: 'Grand World',
      label: 'Grand World T2',
      note: 'Пересадка на бесплатный электробус внутри Vinpearl.',
    },
    es: {
      shortLabel: 'Grand World',
      label: 'Grand World T2',
      note: 'Transbordo gratis a la lanzadera eléctrica de Vinpearl.',
    },
    ko: {
      shortLabel: '그랜드월드',
      label: '그랜드 월드 T2',
      note: '빈펄 내부 무료 전기 셔틀버스로 환승할 수 있습니다.',
    },
  },
  b20_sf: {
    en: {
      shortLabel: 'VinWonders/Safari',
      label: 'VinWonders & Vinpearl Safari',
      note: 'Free shuttles run continuously linking both northern parks.',
    },
    zh: {
      shortLabel: '乐园/动物园',
      label: 'VinWonders 与珍珠野生动物园',
      note: '景区接驳巴士循环运行，串联北岛两大主题乐园。',
    },
    fr: {
      shortLabel: 'VinWonders/Safari',
      label: 'VinWonders & Vinpearl Safari',
      note: 'Navettes continues reliant les deux parcs du Nord.',
    },
    ru: {
      shortLabel: 'VinWonders/Safari',
      label: 'VinWonders и Vinpearl Safari',
      note: 'Внутренние шаттлы регулярно соединяют оба парка на севере.',
    },
    es: {
      shortLabel: 'VinWonders/Safari',
      label: 'VinWonders y Vinpearl Safari',
      note: 'Lanzaderas continuas unen ambos parques del norte.',
    },
    ko: {
      shortLabel: '빈원더스/사파리',
      label: '빈원더스 & 빈펄 사파리',
      note: '내부 전기 셔틀이 북부 두 테마파크를 수시로 연결합니다.',
    },
  },

  // Taxi
  tx_air: {
    en: {
      shortLabel: 'PQC Airport',
      label: 'Phu Quoc Intl. Airport',
      note: 'Xanh SM and traditional taxi stands sit right outside Arrivals.',
    },
    zh: {
      shortLabel: '富国机场',
      label: '富国国际机场',
      note: '到达大厅门外即设 Xanh SM 及传统出租车上客点。',
    },
    fr: {
      shortLabel: 'Aéroport PQC',
      label: 'Aéroport de Phu Quoc',
      note: 'Stations Xanh SM et taxis classiques devant le hall des arrivées.',
    },
    ru: {
      shortLabel: 'Аэропорт PQC',
      label: 'Аэропорт Фукуок',
      note: 'Стоянка Xanh SM и обычного такси прямо у выхода из прилёта.',
    },
    es: {
      shortLabel: 'Aeropuerto PQC',
      label: 'Aeropuerto de Phu Quoc',
      note: 'Parada de Xanh SM y taxis tradicionales frente a Llegadas.',
    },
    ko: {
      shortLabel: '푸꾸옥 공항',
      label: '푸꾸옥 국제공항',
      note: '입국장 바로 앞에서 Xanh SM 및 일반 택시 탑승 가능.',
    },
  },
  tx_bv: {
    en: {
      shortLabel: 'Bai Vong Port',
      label: 'Bai Vong Port',
      note: 'Bai Vong ↔ An Thoi / Sunset Town costs roughly 350,000–500,000 VND/trip.',
    },
    zh: {
      shortLabel: '白翁港',
      label: '白翁港',
      note: '白翁港往返安泰/日落小镇参考车费约 350,000–500,000 越南盾/趟。',
    },
    fr: {
      shortLabel: 'Port Bai Vong',
      label: 'Port de Bai Vong',
      note: 'Bai Vong ↔ An Thoi / Sunset Town : environ 350 000–500 000 VND.',
    },
    ru: {
      shortLabel: 'Порт Байвонг',
      label: 'Порт Байвонг',
      note: 'Байвонг ↔ Антхой / Сансет-Таун: ~350 000–500 000 донгов.',
    },
    es: {
      shortLabel: 'Puerto Bai Vong',
      label: 'Puerto de Bai Vong',
      note: 'Bai Vong ↔ An Thoi / Sunset Town: ~350.000–500.000 VND/viaje.',
    },
    ko: {
      shortLabel: '바이봉항',
      label: '바이봉항',
      note: '바이봉 ↔ 안터이/선셋타운 구간 참고 요금 약 350,000~500,000동.',
    },
  },
  tx_dd: {
    en: {
      shortLabel: 'Duong Dong',
      label: 'Duong Dong Center',
      note: 'Book via the Xanh SM or Grab app to view upfront fare estimates.',
    },
    zh: {
      shortLabel: '阳东镇',
      label: '阳东中心区',
      note: '建议通过 Xanh SM / Grab 应用叫车，提前确认预估车费。',
    },
    fr: {
      shortLabel: 'Duong Dong',
      label: 'Centre de Duong Dong',
      note: 'Réservez via Xanh SM ou Grab pour connaître le tarif estimé.',
    },
    ru: {
      shortLabel: 'Зыонгдонг',
      label: 'Центр Зыонгдонга',
      note: 'Заказывайте через Xanh SM или Grab, чтобы сразу видеть цену.',
    },
    es: {
      shortLabel: 'Duong Dong',
      label: 'Centro de Duong Dong',
      note: 'Reserve por Xanh SM o Grab para ver la tarifa estimada.',
    },
    ko: {
      shortLabel: '즈엉동',
      label: '즈엉동 중심가',
      note: 'Xanh SM·Grab 앱으로 호출하면 예상 요금을 미리 확인할 수 있습니다.',
    },
  },
  tx_bs: {
    en: {
      shortLabel: 'Bai Sao',
      label: 'Bai Sao Beach (No Bus)',
      note: 'Taxi is the easiest way to reach southern beaches without bus routes.',
    },
    zh: {
      shortLabel: '白沙滩',
      label: '白沙滩 Bai Sao（无公交）',
      note: '出租车是前往暂无公交覆盖的南岛海滩最便利的方式。',
    },
    fr: {
      shortLabel: 'Bai Sao',
      label: 'Plage de Bai Sao (sans bus)',
      note: 'Le taxi reste le moyen le plus simple pour les plages du Sud.',
    },
    ru: {
      shortLabel: 'Байсао',
      label: 'Пляж Байсао (без автобуса)',
      note: 'Такси — самый удобный способ добраться до южных пляжей.',
    },
    es: {
      shortLabel: 'Bai Sao',
      label: 'Playa Bai Sao (sin autobús)',
      note: 'El taxi es la opción más cómoda para las playas del sur.',
    },
    ko: {
      shortLabel: '바이사오',
      label: '바이사오 해변 (버스 없음)',
      note: '버스 노선이 없는 남부 해변은 택시 이동이 가장 편리합니다.',
    },
  },
  tx_st: {
    en: {
      shortLabel: 'Sunset Town',
      label: 'Sunset Town (An Thoi)',
      note: 'Door-to-door drop-off at hotels and Anh Duong Cable Car Station.',
    },
    zh: {
      shortLabel: '日落小镇',
      label: '日落小镇 (Sunset Town)',
      note: '直达各酒店门口及香岛缆车阳光站。',
    },
    fr: {
      shortLabel: 'Sunset Town',
      label: 'Sunset Town (An Thoi)',
      note: 'Dépose devant les hôtels et la station de téléphérique Anh Duong.',
    },
    ru: {
      shortLabel: 'Сансет-Таун',
      label: 'Сансет-Таун (Антхой)',
      note: 'Подача прямо к отелям и станции канатки Аньзыонг.',
    },
    es: {
      shortLabel: 'Sunset Town',
      label: 'Sunset Town (An Thoi)',
      note: 'Servicio puerta a puerta a hoteles y estación Anh Duong.',
    },
    ko: {
      shortLabel: '선셋타운',
      label: '선셋 타운 (안터이)',
      note: '호텔 및 혼톰 케이블카 아인즈엉역 앞까지 편리하게 이동합니다.',
    },
  },

  // Electric Car
  ec_gw: {
    en: { shortLabel: 'Grand World', label: 'Grand World T2 Parking', note: 'Main pickup for rides around the Venice canal and northern quarter.' },
    zh: { shortLabel: 'Grand World', label: 'Grand World T2 停车场', note: '北岛威尼斯运河及商业街区电瓶车主要上客点。' },
    fr: { shortLabel: 'Grand World', label: 'Parking T2 Grand World', note: 'Point principal pour parcourir le canal de Venise et le quartier.' },
    ru: { shortLabel: 'Grand World', label: 'Парковка T2 Grand World', note: 'Основная посадка для поездок вдоль канала и по кварталу.' },
    es: { shortLabel: 'Grand World', label: 'Aparcamiento T2 Grand World', note: 'Parada principal para recorrer el canal y la zona norte.' },
    ko: { shortLabel: '그랜드월드', label: '그랜드 월드 T2 주차장', note: '베니스 운하와 북부 상점가 순환 버기 주요 탑승 지점.' },
  },
  ec_vw: {
    en: { shortLabel: 'VinWonders', label: 'VinWonders Phu Quoc Gate', note: 'Free Vinpearl internal electric shuttle from Grand World.' },
    zh: { shortLabel: 'VinWonders', label: 'VinWonders 主题乐园入口', note: '从 Grand World 搭乘珍珠景区免费接驳车直达。' },
    fr: { shortLabel: 'VinWonders', label: 'Entrée VinWonders Phu Quoc', note: 'Navette électrique gratuite Vinpearl depuis Grand World.' },
    ru: { shortLabel: 'VinWonders', label: 'Вход VinWonders Фукуок', note: 'Бесплатный электрошаттл Vinpearl из Grand World.' },
    es: { shortLabel: 'VinWonders', label: 'Entrada VinWonders Phu Quoc', note: 'Lanzadera eléctrica gratuita desde Grand World.' },
    ko: { shortLabel: '빈원더스', label: '빈원더스 푸꾸옥 정문', note: '그랜드 월드에서 출발하는 무료 내부 셔틀로 연결됩니다.' },
  },
  ec_sf: {
    en: { shortLabel: 'Safari', label: 'Vinpearl Safari Gate', note: 'Easy electric transfers for families hopping between northern parks.' },
    zh: { shortLabel: 'Safari', label: '珍珠野生动物园入口', note: '方便亲子家庭轻松往返北岛各主题乐园。' },
    fr: { shortLabel: 'Safari', label: 'Entrée Vinpearl Safari', note: 'Idéal en famille pour circuler sans fatigue entre les parcs.' },
    ru: { shortLabel: 'Safari', label: 'Вход Vinpearl Safari', note: 'Удобная пересадка для семей между парками севера.' },
    es: { shortLabel: 'Safari', label: 'Entrada Vinpearl Safari', note: 'Ideal para familias que combinan varios parques el mismo día.' },
    ko: { shortLabel: '사파리', label: '빈펄 사파리 정문', note: '가족 여행객이 두 공원을 편하게 오갈 수 있습니다.' },
  },
  ec_dd: {
    en: { shortLabel: 'Duong Dong', label: 'Duong Dong Night Market Street', note: 'Short-hop tourist buggies—confirm the flat fare before boarding.' },
    zh: { shortLabel: '阳东镇', label: '阳东夜市街区', note: '中心区短途观光电瓶车，上车前请先确认单程价格。' },
    fr: { shortLabel: 'Duong Dong', label: 'Rue du Marché de nuit', note: 'Petits trajets en buggy — confirmez le tarif avant de monter.' },
    ru: { shortLabel: 'Зыонгдонг', label: 'Улица ночного рынка', note: 'Короткие поездки на электрокаре — уточняйте цену до посадки.' },
    es: { shortLabel: 'Duong Dong', label: 'Calle del mercado nocturno', note: 'Buggies de trayecto corto; confirme la tarifa antes de subir.' },
    ko: { shortLabel: '즈엉동', label: '즈엉동 야시장 거리', note: '시내 단거리 버기는 탑승 전 구간 요금을 먼저 확인하세요.' },
  },
  ec_st: {
    en: { shortLabel: 'Sunset Town', label: 'Sunset Town Promenade', note: 'Buggy rides around the Mediterranean hillside, Kiss Bridge & Vui-Fest.' },
    zh: { shortLabel: '日落小镇', label: '日落小镇步行街', note: '电瓶车穿梭地中海风情山坡、亲吻桥与 Vui-Fest 夜市。' },
    fr: { shortLabel: 'Sunset Town', label: 'Promenade de Sunset Town', note: 'Buggy desservant le quartier méditerranéen, Kiss Bridge et Vui-Fest.' },
    ru: { shortLabel: 'Сансет-Таун', label: 'Променад Сансет-Таун', note: 'Багги по холму, к Мосту Поцелуев и ярмарке Vui-Fest.' },
    es: { shortLabel: 'Sunset Town', label: 'Paseo de Sunset Town', note: 'Buggy por la zona mediterránea, Kiss Bridge y Vui-Fest.' },
    ko: { shortLabel: '선셋타운', label: '선셋 타운 산책로', note: '지중해풍 언덕·키스브리지·부이페스트 야시장을 순환합니다.' },
  },

  // LRT
  lrt_ap: {
    en: { shortLabel: 'Airport (2027)', label: 'Phu Quoc Airport LRT Station (In progress)', note: 'Northern terminus of LRT Phase 1 integrated with the airport terminal.' },
    zh: { shortLabel: '机场站 (2027)', label: '富国机场轻轨站（在建）', note: '一期起点站，衔接富国国际机场航站楼。' },
    fr: { shortLabel: 'Aéroport (2027)', label: 'Station LRT Aéroport (en chantier)', note: 'Terminus nord de la phase 1 relié au terminal aérien.' },
    ru: { shortLabel: 'Аэропорт (2027)', label: 'Ст. ЛРТ Аэропорт (строится)', note: 'Начальная станция этапа 1 рядом с терминалом аэропорта.' },
    es: { shortLabel: 'Aeropuerto (2027)', label: 'Estación LRT Aeropuerto (en obra)', note: 'Inicio de la fase 1 conectado con la terminal aérea.' },
    ko: { shortLabel: '공항역 (2027)', label: '푸꾸옥 공항 LRT역 (공사 중)', note: '국제공항 터미널과 연결되는 1단계 기점역입니다.' },
  },
  lrt_m1: {
    en: { shortLabel: 'DT.975 (Long Beach)', label: 'DT.975 Median Station Cluster', note: 'Standard 1,435 mm double track serving the Long Beach resort strip.' },
    zh: { shortLabel: 'DT.975 长滩站', label: 'DT.975 中央隔离带车站群', note: '1,435 毫米准轨双线，贯穿长滩度假带（全线约 6–7 站）。' },
    fr: { shortLabel: 'DT.975 (Bai Truong)', label: 'Stations sur la DT.975', note: 'Double voie standard 1 435 mm desservant Bai Truong (~6–7 stations).' },
    ru: { shortLabel: 'DT.975 (Байчыонг)', label: 'Станции вдоль DT.975', note: 'Двухпутная линия 1 435 мм вдоль курортов Байчыонг (~6–7 станций).' },
    es: { shortLabel: 'DT.975 (Bai Truong)', label: 'Estaciones eje DT.975', note: 'Doble vía de 1.435 mm por el corredor hotelero (~6–7 estaciones).' },
    ko: { shortLabel: 'DT.975 (롱비치)', label: 'DT.975 중앙분리대 역세권', note: '1,435mm 표준궤 복선으로 바이쯔엉 리조트 축을 지납니다.' },
  },
  lrt_m2: {
    en: { shortLabel: 'Depot · South DT.975', label: 'Depot & South DT.975 Cluster', note: 'Design speed 70–100 km/h, cutting travel time to ~20 min.' },
    zh: { shortLabel: '车辆段 · 南段', label: '车辆段及 DT.975 南段车站', note: '设计时速 70–100 公里，预计将行程缩短至约 20 分钟。' },
    fr: { shortLabel: 'Dépôt · Sud DT.975', label: 'Dépôt et stations Sud DT.975', note: 'Vitesse de 70–100 km/h, trajet réduit à environ 20 minutes.' },
    ru: { shortLabel: 'Депо · Юг DT.975', label: 'Депо и южные станции DT.975', note: 'Скорость 70–100 км/ч, время в пути сократится до ~20 мин.' },
    es: { shortLabel: 'Cocheras · Sur DT.975', label: 'Cocheras y eje sur DT.975', note: 'Velocidad de 70–100 km/h, reduciendo el viaje a ~20 min.' },
    ko: { shortLabel: '차량기지 · 남단', label: '차량기지 & DT.975 남부역', note: '설계 시속 70~100km, 소요 시간 약 20분 단축 예상.' },
  },
  lrt_apec: {
    en: { shortLabel: 'APEC Blvd (2027)', label: 'APEC Blvd & Convention Center Station', note: 'Not yet operating—please use taxi or private car today.' },
    zh: { shortLabel: 'APEC 大道 (2027)', label: 'APEC 大道与会议中心轻轨站', note: '尚未投入运营，当前请改乘出租车或包车。' },
    fr: { shortLabel: 'Bd APEC (2027)', label: 'Station Bd APEC & Centre des congrès', note: 'Non encore en service — utilisez le taxi ou la voiture.' },
    ru: { shortLabel: 'Пр. APEC (2027)', label: 'Ст. ЛРТ Пр. APEC и Конгресс-центр', note: 'Пока не работает — сейчас пользуйтесь такси или авто.' },
    es: { shortLabel: 'Av. APEC (2027)', label: 'Estación Av. APEC y Centro de Convenciones', note: 'Aún sin servicio; utilice taxi o coche por ahora.' },
    ko: { shortLabel: 'APEC 대로 (2027)', label: 'APEC 대로·컨벤션센터역', note: '미개통 상태이므로 현재는 택시나 렌터카를 이용하세요.' },
  },

  // Coach
  co_bv: {
    en: { shortLabel: 'Bai Vong Port', label: 'Bai Vong Ferry Port Parking', note: 'Coach transfers operated by Rach Gia / Ha Tien ferry companies.' },
    zh: { shortLabel: '白翁港', label: '白翁高速船码头停车场', note: '迪石/河仙航线船务公司的接驳客车在此候客。' },
    fr: { shortLabel: 'Port Bai Vong', label: 'Parking du port de Bai Vong', note: 'Navettes des compagnies de ferries Rach Gia et Ha Tien.' },
    ru: { shortLabel: 'Порт Байвонг', label: 'Парковка порта Байвонг', note: 'Автобусы паромных компаний из Ратьзя и Хатьена.' },
    es: { shortLabel: 'Puerto Bai Vong', label: 'Aparcamiento del puerto Bai Vong', note: 'Autocares de conexión de ferris desde Rach Gia y Ha Tien.' },
    ko: { shortLabel: '바이봉항', label: '바이봉 고속선 항구 주차장', note: '락자·하띠엔 선사 연계 셔틀버스가 도착 시간에 맞춰 대기합니다.' },
  },
  co_hn: {
    en: { shortLabel: 'DT.47 Axis', label: 'Ham Ninh – DT.47 Junction', note: 'East-island trunk road heading into center or south.' },
    zh: { shortLabel: 'DT.47 干道', label: '咸宁 – DT.47 交叉口', note: '东岛主干道，通往镇中心或衔接南岛路线。' },
    fr: { shortLabel: 'Axe DT.47', label: 'Carrefour Ham Ninh – DT.47', note: 'Axe est menant vers le centre ou le Sud de l’île.' },
    ru: { shortLabel: 'Трасса DT.47', label: 'Перекрёсток Хамнинь – DT.47', note: 'Восточная магистраль в центр или на юг острова.' },
    es: { shortLabel: 'Eje DT.47', label: 'Cruce Ham Ninh – DT.47', note: 'Eje oriental hacia el centro o el sur de la isla.' },
    ko: { shortLabel: 'DT.47 축', label: '함닌 – DT.47 교차로', note: '동부 간선도로로 시내 또는 남부 방면으로 연결됩니다.' },
  },
  co_dd: {
    en: { shortLabel: 'Duong Dong', label: 'Duong Dong Ward Center', note: 'Drop-offs along the main streets of the central town.' },
    zh: { shortLabel: '阳东镇', label: '阳东坊中心区', note: '沿岛中心主干道各站点陆续下客。' },
    fr: { shortLabel: 'Duong Dong', label: 'Centre de Duong Dong', note: 'Dépose le long des axes principaux du centre-ville.' },
    ru: { shortLabel: 'Зыонгдонг', label: 'Центр района Зыонгдонг', note: 'Высадка вдоль главных улиц центра острова.' },
    es: { shortLabel: 'Duong Dong', label: 'Centro de Duong Dong', note: 'Paradas a lo largo de las avenidas principales.' },
    ko: { shortLabel: '즈엉동', label: '즈엉동 중심가', note: '중심가 주요 도로를 따라 하차 지점이 이어집니다.' },
  },
  co_ht: {
    en: { shortLabel: 'Hotels / Tour Stops', label: 'Tran Hung Dao Hotels & Tour Groups', note: 'Chartered 16–45 seat coaches serving private groups.' },
    zh: { shortLabel: '酒店 / 团队景点', label: '陈兴道酒店带及团队景区', note: '提供 16–45 座旅游大巴承接家庭及企业定制行程。' },
    fr: { shortLabel: 'Hôtels / Tours', label: 'Hôtels Tran Hung Dao & groupes', note: 'Autocars privés 16–45 places selon votre programme.' },
    ru: { shortLabel: 'Отели / Туры', label: 'Отели Чан Хынг Дао и экскурсии', note: 'Заказные автобусы на 16–45 мест для больших групп.' },
    es: { shortLabel: 'Hoteles / Tours', label: 'Hoteles Tran Hung Dao y grupos', note: 'Autocares privados de 16–45 plazas a medida.' },
    ko: { shortLabel: '호텔 / 투어지', label: '쩐흥다오 호텔 단지 & 단체 투어', note: '16~45인승 전세 버스로 대가족·단체 일정을 지원합니다.' },
  },

  // Motorbike
  mb_dd: {
    en: { shortLabel: 'Duong Dong', label: 'Duong Dong Center (Pickup)', note: 'Hub for bike rentals with hotel or airport drop-off.' },
    zh: { shortLabel: '阳东镇', label: '阳东镇中心（取车点）', note: '集中众多租车行，支持酒店或机场送车。' },
    fr: { shortLabel: 'Duong Dong', label: 'Centre de Duong Dong (retrait)', note: 'Nombreuses agences livrant à l’hôtel ou à l’aéroport.' },
    ru: { shortLabel: 'Зыонгдонг', label: 'Центр Зыонгдонга (прокат)', note: 'Множество пунктов проката с доставкой к отелю или аэропорту.' },
    es: { shortLabel: 'Duong Dong', label: 'Centro de Duong Dong (entrega)', note: 'Zona con más tiendas que entregan en hotel o aeropuerto.' },
    ko: { shortLabel: '즈엉동', label: '즈엉동 중심가 (수령)', note: '호텔·공항 배달을 지원하는 대여 업체가 밀집해 있습니다.' },
  },
  mb_ol: {
    en: { shortLabel: 'Ong Lang', label: 'Ong Lang Beach', note: 'Flat west-coast road with easy sunset pull-overs.' },
    zh: { shortLabel: '翁朗', label: '翁朗海滩', note: '西海岸道路平缓，方便随时停靠欣赏日落。' },
    fr: { shortLabel: 'Ong Lang', label: 'Plage d’Ong Lang', note: 'Route côtière plate, idéale pour admirer le coucher de soleil.' },
    ru: { shortLabel: 'Онг-Ланг', label: 'Пляж Онг-Ланг', note: 'Ровная западная дорога с удобными остановками на закате.' },
    es: { shortLabel: 'Ong Lang', label: 'Playa Ong Lang', note: 'Carretera costera plana, fácil parar para ver el atardecer.' },
    ko: { shortLabel: '옹랑', label: '옹랑 해변', note: '평탄한 서해안 도로로 일몰 감상 시 잠시 멈추기 좋습니다.' },
  },
  mb_rv: {
    en: { shortLabel: 'Rach Vem', label: 'Rach Vem Village (Dirt road note)', note: 'No bus service; last stretch is red dirt road—ride slowly.' },
    zh: { shortLabel: '拉维姆', label: '拉维姆渔村（注意土路）', note: '暂无公交直达，部分红土路段请减速慢行。' },
    fr: { shortLabel: 'Rach Vem', label: 'Village de Rach Vem (piste)', note: 'Sans bus ; dernière section en terre rouge, roulez prudemment.' },
    ru: { shortLabel: 'Ратьвем', label: 'Деревня Ратьвем (грунтовка)', note: 'Автобусов нет; есть участок красной грунтовки — езжайте осторожно.' },
    es: { shortLabel: 'Rach Vem', label: 'Aldea Rach Vem (camino de tierra)', note: 'Sin autobús; hay tramos de tierra roja, conduzca despacio.' },
    ko: { shortLabel: '락벰', label: '락벰 어촌 (비포장 주의)', note: '버스 미운행 구간이며 붉은 흙길 구간에서는 서행하세요.' },
  },
  mb_hn: {
    en: { shortLabel: 'Ham Ninh', label: 'Suoi Tranh & Ham Ninh Village', note: 'Great stop for floating-raft seafood and east-coast sunrise.' },
    zh: { shortLabel: '咸宁', label: '争泉与咸宁渔村', note: '方便品尝水上渔排海鲜并欣赏东海岸日出。' },
    fr: { shortLabel: 'Ham Ninh', label: 'Suoi Tranh & village de Ham Ninh', note: 'Halte parfaite pour les fruits de mer et le lever du soleil.' },
    ru: { shortLabel: 'Хамнинь', label: 'Суойчань и деревня Хамнинь', note: 'Удобно заехать за морепродуктами и встретить рассвет.' },
    es: { shortLabel: 'Ham Ninh', label: 'Suoi Tranh y aldea Ham Ninh', note: 'Parada ideal para mariscos frescos y el amanecer.' },
    ko: { shortLabel: '함닌', label: '수오이짠 & 함닌 어촌', note: '수상 해산물 식당과 동해안 일출 감상 코스로 좋습니다.' },
  },
  mb_bs: {
    en: { shortLabel: 'Bai Sao', label: 'Bai Sao / South Island', note: 'North-to-South is ~45–50 km—split across days to stay rested.' },
    zh: { shortLabel: '白沙滩', label: '白沙滩 / 南岛', note: '提示：北岛至南岛约 45–50 公里，建议分天游览以免疲惫。' },
    fr: { shortLabel: 'Bai Sao', label: 'Bai Sao / Sud de l’île', note: 'Nord–Sud : ~45–50 km, mieux vaut répartir sur plusieurs jours.' },
    ru: { shortLabel: 'Байсао', label: 'Байсао / Юг острова', note: 'С севера на юг ~45–50 км — лучше разделить на разные дни.' },
    es: { shortLabel: 'Bai Sao', label: 'Bai Sao / Sur de la isla', note: 'Norte a sur: ~45–50 km; conviene dividirlo en dos días.' },
    ko: { shortLabel: '바이사오', label: '바이사오 / 남부', note: '북부~남부는 약 45~50km로 일정을 나눠 이동하는 것이 좋습니다.' },
  },

  // Self-drive car
  car_ap: {
    en: { shortLabel: 'PQC Airport', label: 'Phu Quoc Airport (Pickup)', note: '4–7 seat car handover available at Arrivals or hotel lobby.' },
    zh: { shortLabel: '富国机场', label: '富国机场（取车）', note: '支持 4–7 座轿车在机场或酒店大堂交车。' },
    fr: { shortLabel: 'Aéroport PQC', label: 'Aéroport de Phu Quoc (retrait)', note: 'Remise de véhicules 4–7 places à l’aéroport ou à l’hôtel.' },
    ru: { shortLabel: 'Аэропорт PQC', label: 'Аэропорт Фукуок (подача)', note: 'Выдача авто на 4–7 мест у аэропорта или отеля.' },
    es: { shortLabel: 'Aeropuerto PQC', label: 'Aeropuerto Phu Quoc (entrega)', note: 'Entrega de autos 4–7 plazas en aeropuerto u hotel.' },
    ko: { shortLabel: '푸꾸옥 공항', label: '푸꾸옥 공항 (차량 인수)', note: '공항이나 호텔 로비에서 4~7인승 차량을 인수할 수 있습니다.' },
  },
  car_hn: {
    en: { shortLabel: 'Ham Ninh', label: 'Ham Ninh Fishing Village (DT.47)', note: 'Smooth paved road ideal for families exploring East & South.' },
    zh: { shortLabel: '咸宁', label: '咸宁渔村 (DT.47)', note: '柏油路面平坦宽敞，适合家庭自驾串联东南海岸。' },
    fr: { shortLabel: 'Ham Ninh', label: 'Village de Ham Ninh (DT.47)', note: 'Route asphaltée agréable pour les familles vers l’Est et le Sud.' },
    ru: { shortLabel: 'Хамнинь', label: 'Деревня Хамнинь (DT.47)', note: 'Хороший асфальт для семейных поездок на восток и юг.' },
    es: { shortLabel: 'Ham Ninh', label: 'Aldea Ham Ninh (DT.47)', note: 'Asfalto cómodo para familias rumbo al este y sur.' },
    ko: { shortLabel: '함닌', label: '함닌 어촌 (DT.47)', note: '포장도로가 잘 정비돼 가족 동부·남부 드라이브에 쾌적합니다.' },
  },
  car_hq: {
    en: { shortLabel: 'Ho Quoc Pagoda', label: 'Ho Quoc Pagoda', note: 'Sheltered from sun/rain; easy morning stop along the southeast coast.' },
    zh: { shortLabel: '护国寺', label: '护国寺', note: '遮阳挡雨，适合上午顺路串联东南海岸景点。' },
    fr: { shortLabel: 'Pagode Ho Quoc', label: 'Pagode Ho Quoc', note: 'Confort par tout temps, étape matinale idéale au Sud-Est.' },
    ru: { shortLabel: 'Пагода Хокуок', label: 'Пагода Хокуок', note: 'Комфорт от жары и дождя на утреннем маршруте юго-востока.' },
    es: { shortLabel: 'Pagoda Ho Quoc', label: 'Pagoda Ho Quoc', note: 'Protegido del sol y lluvia; ideal por la mañana.' },
    ko: { shortLabel: '호꾸옥사', label: '호꾸옥 사원', note: '햇볕·비를 피할 수 있어 남동부 오전 코스로 묶기 좋습니다.' },
  },
  car_bs: {
    en: { shortLabel: 'Bai Sao', label: 'Bai Sao & Phu Quoc Prison', note: 'Plenty of trunk space for beach gear along DT.46.' },
    zh: { shortLabel: '白沙滩', label: '白沙滩与富国监狱遗址', note: '沿 DT.46 道路行驶，后备箱轻松容纳行李与海滩装备。' },
    fr: { shortLabel: 'Bai Sao', label: 'Bai Sao & Prison de Phu Quoc', note: 'Grand coffre pratique pour vos affaires de plage sur la DT.46.' },
    ru: { shortLabel: 'Байсао', label: 'Байсао и тюрьма Фукуока', note: 'Удобно везти багаж и пляжные вещи по трассе DT.46.' },
    es: { shortLabel: 'Bai Sao', label: 'Bai Sao y Prisión de Phu Quoc', note: 'Amplio maletero para equipaje y playa por la DT.46.' },
    ko: { shortLabel: '바이사오', label: '바이사오 & 푸꾸옥 수용소', note: 'DT.46 축에서 짐과 물놀이 장비를 여유롭게 실을 수 있습니다.' },
  },
  car_st: {
    en: { shortLabel: 'Sunset Town', label: 'Sunset Town (DT.975)', note: 'Direct return to the Airport or Duong Dong via DT.975.' },
    zh: { shortLabel: '日落小镇', label: '日落小镇 (DT.975)', note: '可经 DT.975 大道直返富国机场或阳东镇。' },
    fr: { shortLabel: 'Sunset Town', label: 'Sunset Town (DT.975)', note: 'Retour direct vers l’aéroport ou Duong Dong par la DT.975.' },
    ru: { shortLabel: 'Сансет-Таун', label: 'Сансет-Таун (DT.975)', note: 'Прямой выезд по DT.975 в аэропорт или Зыонгдонг.' },
    es: { shortLabel: 'Sunset Town', label: 'Sunset Town (DT.975)', note: 'Regreso directo al aeropuerto o Duong Dong por DT.975.' },
    ko: { shortLabel: '선셋타운', label: '선셋 타운 (DT.975)', note: 'DT.975 대로를 따라 공항이나 즈엉동으로 바로 연결됩니다.' },
  },

  // Boat & Cable Car
  bf_st: {
    en: { shortLabel: 'Anh Duong Stn.', label: 'Anh Duong Station (Sunset Town)', note: 'Departure terminal for the 3-wire sea-crossing cable car.' },
    zh: { shortLabel: '阳光站', label: '阳光站（日落小镇）', note: '香岛三索跨海缆车始发站。' },
    fr: { shortLabel: 'St. Anh Duong', label: 'Station Anh Duong (Sunset Town)', note: 'Départ du téléphérique marin à 3 câbles vers Hon Thom.' },
    ru: { shortLabel: 'Ст. Аньзыонг', label: 'Станция Аньзыонг (Сансет-Таун)', note: 'Отправление 3-канатной дороги над морем на Хонтхом.' },
    es: { shortLabel: 'Est. Anh Duong', label: 'Estación Anh Duong (Sunset Town)', note: 'Salida del teleférico marino de 3 cables hacia Hon Thom.' },
    ko: { shortLabel: '아인즈엉역', label: '아인즈엉역 (선셋 타운)', note: '혼톰섬행 3선 해상 케이블카 출발역입니다.' },
  },
  bf_ht: {
    en: { shortLabel: 'Hon Thom', label: 'Hon Thom Station (Aquatopia)', note: 'Largest southern island featuring Aquatopia Water Park & Bai Trao.' },
    zh: { shortLabel: '香岛', label: '香岛站 (Aquatopia)', note: '南岛群岛最大岛屿，设有 Aquatopia 水上乐园及 Bai Trao 海滩。' },
    fr: { shortLabel: 'Hon Thom', label: 'Gare de Hon Thom (Aquatopia)', note: 'Plus grande île du Sud avec le parc aquatique Aquatopia.' },
    ru: { shortLabel: 'Хонтхом', label: 'Станция Хонтхом (Aquatopia)', note: 'Крупнейший южный остров с аквапарком Aquatopia и пляжем Байчао.' },
    es: { shortLabel: 'Hon Thom', label: 'Estación Hon Thom (Aquatopia)', note: 'La isla más grande del sur, con Aquatopia y playa Bai Trao.' },
    ko: { shortLabel: '혼톰섬', label: '혼톰역 (아쿠아토피아)', note: '아쿠아토피아 워터파크와 바이짜오 해변이 있는 최대 남부 섬.' },
  },
  bf_port: {
    en: { shortLabel: 'An Thoi Port', label: 'An Thoi Port (Speedboat Pier)', note: 'Departure pier for island-hopping boats (Bai Vong handles mainland ferries).' },
    zh: { shortLabel: '安泰港', label: '安泰港（快艇码头）', note: '跳岛快艇出发港（白翁港负责往返大陆的高速船）。' },
    fr: { shortLabel: 'Port An Thoi', label: 'Port d’An Thoi (hors-bords)', note: 'Embarquement vers les îlots (Bai Vong dessert le continent).' },
    ru: { shortLabel: 'Порт Антхой', label: 'Порт Антхой (катера)', note: 'Отправление катеров на острова (паромы на материк — из Байвонга).' },
    es: { shortLabel: 'Puerto An Thoi', label: 'Puerto An Thoi (lanchas)', note: 'Muelle de lanchas a islotes (ferris continentales en Bai Vong).' },
    ko: { shortLabel: '안터이항', label: '안터이항 (스피드보트 선착장)', note: '부속섬 투어 보트 출발지 (육지 고속선은 바이봉항 이용).' },
  },
  bf_mt: {
    en: { shortLabel: 'Mong Tay · Gam Ghi', label: 'Hon Mong Tay & Hon Gam Ghi', note: 'Natural coral snorkeling stops (check Southwest monsoon swells).' },
    zh: { shortLabel: '指甲岛·甘吉岛', label: '指甲岛与甘吉岛', note: '天然珊瑚浮潜点（西南季风期请留意海浪状况）。' },
    fr: { shortLabel: 'Mong Tay · Gam Ghi', label: 'Hon Mong Tay & Hon Gam Ghi', note: 'Snorkeling corallien (vérifiez la houle en mousson du Sud-Ouest).' },
    ru: { shortLabel: 'Монгтай · Гамги', label: 'Хон Монгтай и Хон Гамги', note: 'Снорклинг у коралловых рифов (учитывайте волны в сезон дождей).' },
    es: { shortLabel: 'Mong Tay · Gam Ghi', label: 'Hon Mong Tay y Hon Gam Ghi', note: 'Snorkel en corales naturales (revise el oleaje del monzón).' },
    ko: { shortLabel: '몽따이 · 감기', label: '혼몽따이 & 혼감기', note: '천연 산호 스노클링 명소 (남서 계절풍 시기 파도 유의).' },
  },
  bf_mr: {
    en: { shortLabel: 'May Rut · Bai Vong', label: 'Hon May Rut & Bai Vong Ferry Link', note: 'End of island tour or transfer to mainland ferries at Bai Vong.' },
    zh: { shortLabel: '梅鲁岛·白翁港', label: '梅鲁岛及白翁港（大陆航线）', note: '跳岛行程终点，或前往白翁港衔接往返大陆的高速船。' },
    fr: { shortLabel: 'May Rut · Bai Vong', label: 'Hon May Rut & lien port Bai Vong', note: 'Fin de sortie en mer ou correspondance ferry vers le continent.' },
    ru: { shortLabel: 'Мейрут · Байвонг', label: 'Хон Мейрут и связь с Байвонгом', note: 'Финал морского тура или пересадка на паром до материка.' },
    es: { shortLabel: 'May Rut · Bai Vong', label: 'Hon May Rut y enlace Bai Vong', note: 'Final del tour de islas o enlace al ferri continental.' },
    ko: { shortLabel: '메이룻 · 바이봉항', label: '혼메이룻 & 바이봉항 (육지선)', note: '섬 투어 종점 또는 바이봉항 육지행 고속선 연계.' },
  },
};

export function getLocalizedStopCopy(
  stopId: string,
  lang: Language,
  fallback: LocalizedStopCopy
): LocalizedStopCopy {
  if (lang === 'vi') return fallback;
  return STOP_COPY[stopId]?.[lang] || fallback;
}
