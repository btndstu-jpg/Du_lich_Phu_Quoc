import React from 'react';

/**
 * Transparent-background animated vector scene featuring an authentic
 * Sun PhuQuoc Airways Airbus A321neo livery (white fuselage, Flame Scarlet
 * title & tail fin, Vietnamese flag, golden nine-petal sun emblem, sharklet),
 * gliding down, dropping off 3 animated travelers walking toward Phu Quoc
 * Island surrounded by soft watercolor blue ocean washes and gentle ripples.
 */
export const AirportArrivalScene: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div className={`relative w-full bg-transparent select-none ${className}`}>
      <svg
        viewBox="0 14 540 208"
        className="w-full h-auto block overflow-visible bg-transparent"
        role="img"
        aria-label="Hoạt ảnh máy bay Sun PhuQuoc Airways hạ cánh xuống Phú Quốc, thả khách di chuyển khám phá đảo Ngọc giữa làn nước biển xanh"
      >
        <defs>
          {/* Authentic Sun PhuQuoc Airways Flame Scarlet & Golden Sunrise Livery */}
          <linearGradient id="spaFuselage" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id="spaTailRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E12D39" />
            <stop offset="55%" stopColor="#C81E2B" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="spaBellyWave" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#C81E2B" />
            <stop offset="55%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.88" />
          </linearGradient>

          {/* Flight contrail & runway trail gradients */}
          <linearGradient id="spaTrailLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#0284C7" stopOpacity="0.32" />
            <stop offset="78%" stopColor="#0EA5E9" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#C81E2B" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="spaContrailGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.05" />
            <stop offset="58%" stopColor="#0EA5E9" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.58" />
          </linearGradient>

          {/* Soft Watercolor Blue Ocean Washes Around Phu Quoc Island */}
          <radialGradient id="seaWashDeep" cx="50%" cy="54%" r="50%">
            <stop offset="0%" stopColor="#0284C7" stopOpacity="0.34" />
            <stop offset="48%" stopColor="#0EA5E9" stopOpacity="0.2" />
            <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="seaWashTurq" cx="46%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.32" />
            <stop offset="52%" stopColor="#38BDF8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="seaWashAzure" cx="54%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#0369A1" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#0284C7" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
          </radialGradient>
          <filter id="seaWatercolorBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
          <linearGradient id="islandLushGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0F766E" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        {/* Subtle transparent-friendly drifting clouds */}
        <g
          className="animate-pq-cloud-a"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.45"
        >
          <path d="M52,58 h36 a8.5,8.5 0 0 0 -2,-15.5 a11.5,11.5 0 0 0 -22,-2 a7.5,7.5 0 0 0 -12,17.5" />
        </g>
        <g
          className="animate-pq-cloud-b"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.38"
        >
          <path d="M298,42 h29 a6.5,6.5 0 0 0 -1.5,-12.5 a9.5,9.5 0 0 0 -17.5,-2 a5.5,5.5 0 0 0 -10,14.5" />
        </g>
        <g
          fill="none"
          stroke="#64748B"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.36"
        >
          <path d="M412,72 q4,-4 8,0 q4,-4 8,0" />
          <path d="M434,60 q3,-3 6,0 q3,-3 6,0" />
        </g>

        {/* === SOFT WATERCOLOR BLUE SEA BLEEDS AROUND PHU QUOC ISLAND (transparent outer edges) === */}
        <g transform="translate(464, 191)" pointerEvents="none">
          <g className="animate-pq-sea-breathe" filter="url(#seaWatercolorBlur)">
            <ellipse cx="4" cy="4" rx="82" ry="30" fill="url(#seaWashDeep)" />
            <ellipse cx="-26" cy="8" rx="48" ry="20" fill="url(#seaWashTurq)" />
            <ellipse cx="32" cy="-2" rx="46" ry="18" fill="url(#seaWashAzure)" />
            <path
              d="M-66,8 C-52,-14 -12,-18 16,-10 C42,-16 68,-6 74,10 C68,28 24,32 -12,28 C-48,30 -72,22 -66,8 Z"
              fill="#0EA5E9"
              fillOpacity="0.16"
            />
          </g>
          {/* Delicate rippling blue wave lines */}
          <g
            fill="none"
            strokeLinecap="round"
            className="animate-pq-wave-drift"
          >
            <path d="M-54,14 q12,-5 24,0 t24,0 t24,0 t24,0" stroke="#0284C7" strokeWidth="1.35" strokeOpacity="0.48" />
            <path d="M-38,22 q11,-4 22,0 t22,0 t22,0" stroke="#0EA5E9" strokeWidth="1.2" strokeOpacity="0.42" />
            <path d="M-22,29 q9,-3 18,0 t18,0" stroke="#38BDF8" strokeWidth="1" strokeOpacity="0.38" />
          </g>
          <path
            d="M-46,4 q10,-4 20,0 t20,0 t20,0 t20,0"
            fill="none"
            stroke="#06B6D4"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeOpacity="0.42"
          />
        </g>

        {/* Curved flight approach contrail */}
        <path
          d="M 8,34 C 86,50 132,100 184,164"
          fill="none"
          stroke="url(#spaContrailGrad)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeDasharray="4 6"
          className="animate-pq-contrail"
        />

        {/* Minimal runway & arrival axis */}
        <path
          d="M 42,193 L 266,193"
          fill="none"
          stroke="url(#spaTrailLine)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <g stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.45">
          <line x1="86" y1="193" x2="104" y2="193" />
          <line x1="122" y1="193" x2="140" y2="193" />
          <line x1="158" y1="193" x2="176" y2="193" />
        </g>

        {/* Animated coral-to-red route path guiding travelers straight to Đảo Ngọc */}
        <path
          d="M 232,193 L 448,193"
          fill="none"
          stroke="#C81E2B"
          strokeWidth="1.9"
          strokeDasharray="5 7"
          strokeLinecap="round"
          strokeOpacity="0.82"
          className="animate-pq-dash"
        />

        {/* Minimalist Phu Quoc Island Landmark nestled inside the watercolor blue sea */}
        <g transform="translate(442,192)">
          {/* Soft warm sandy shore crescent */}
          <path
            d="M-4,1 Q22,-7 48,-4 Q62,-2 70,2 Q46,6 18,5 Q4,5 -4,1 Z"
            fill="#FDE68A"
            fillOpacity="0.58"
          />
          {/* Lush emerald island hills */}
          <path
            d="M2,0 Q18,-21 36,-13 Q49,-25 63,-6 Q66,-2 68,0 Z"
            fill="url(#islandLushGrad)"
            stroke="#0F766E"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M16,0 Q29,-12 43,-6 Q52,-13 61,0 Z"
            fill="#42AE85"
            fillOpacity="0.55"
          />
          {/* Coastal palm tree silhouette */}
          <path
            d="M48,-14 Q52,-29 47,-40"
            fill="none"
            stroke="#0F766E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g transform="translate(47,-40)" fill="none" stroke="#10B981" strokeWidth="2.1" strokeLinecap="round">
            <path d="M0,0 Q-10,-4 -15,3" />
            <path d="M0,0 Q-6,-10 2,-12" />
            <path d="M0,0 Q10,-6 15,2" />
            <path d="M0,0 Q10,2 11,9" />
          </g>
          {/* Destination location pin with subtle pulse */}
          <g transform="translate(20,-30)">
            <circle className="animate-pq-pin-pulse" cx="0" cy="0" r="5" fill="#C81E2B" opacity="0" />
            <path
              d="M0,-12.5 C-5.8,-12.5 -9.8,-8.2 -9.8,-2.5 C-9.8,3.6 0,13.2 0,13.2 C0,13.2 9.8,3.6 9.8,-2.5 C9.8,-8.2 5.8,-12.5 0,-12.5 Z"
              fill="#C81E2B"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="-2.8" r="3.2" fill="#FDE68A" />
          </g>
          <text
            x="24"
            y="18"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.9"
            fill="#0C4A6E"
            style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.85)', strokeWidth: 3 }}
          >
            ĐẢO NGỌC
          </text>
        </g>

        {/* Ground shadow under Sun PhuQuoc A321neo */}
        <ellipse
          className="animate-pq-plane-shadow"
          cx="0"
          cy="0"
          rx="52"
          ry="4.2"
          fill="#0F172A"
          opacity="0"
        />

        {/* Portable Boarding Stairs (unfolds from front L1 passenger door) */}
        <g className="animate-pq-stairs" opacity="0">
          <line x1="215" y1="169" x2="233" y2="192" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="220" y1="169" x2="238" y2="192" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
          <g stroke="#C81E2B" strokeWidth="1.6" strokeLinecap="round">
            <line x1="217" y1="174" x2="224" y2="174" />
            <line x1="220" y1="179" x2="227" y2="179" />
            <line x1="224" y1="184" x2="231" y2="184" />
            <line x1="227" y1="189" x2="234" y2="189" />
          </g>
          <circle cx="235" cy="192" r="2.2" fill="#0F172A" />
        </g>

        {/* === SUN PHUQUOC AIRWAYS — AIRBUS A321NEO (authentic Flame Scarlet & Golden 9-Petal Sun Livery) === */}
        <g className="animate-pq-plane">
          {/* Far horizontal stabilizer */}
          <path d="M-50,-1 L-66,-3.5 L-62,1.5 L-46,2 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.6" />

          {/* Landing gear (extends cleanly before touchdown) */}
          <g className="animate-pq-gear" stroke="#334155" strokeWidth="2" strokeLinecap="round">
            {/* Nose gear */}
            <line x1="40" y1="9.5" x2="41" y2="25" />
            <circle cx="41" cy="26" r="2.7" fill="#0F172A" stroke="none" />
            {/* Main A321 dual bogie gear */}
            <line x1="-2" y1="9.5" x2="-3" y2="25" />
            <circle cx="-6" cy="26" r="3.1" fill="#0F172A" stroke="none" />
            <circle cx="0" cy="26" r="3.1" fill="#0F172A" stroke="none" />
          </g>

          {/* Iconic Flame Scarlet Vertical Tail Fin */}
          <path
            d="M-38,-3 L-60,-30 C-61,-31.5 -55,-32.5 -48,-29 L-19,-5.5 Z"
            fill="url(#spaTailRed)"
            stroke="#991B1B"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Long, Sleek Airbus A321neo Pristine White Fuselage */}
          <path
            d="M-54,-2 C-42,-9 -20,-10.5 14,-10.5 L38,-10.5 C51,-10.5 60,-4.2 63,2 C60,7.8 49,9.8 34,9.8 L-24,9.8 C-40,9.8 -52,5.6 -59,1.2 C-57,-0.4 -55.5,-1.2 -54,-2 Z"
            fill="url(#spaFuselage)"
            stroke="#334155"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />

          {/* Signature Flame-Scarlet-to-Gold Sunset Ribbon sweeping into tail */}
          <path
            d="M-56,2.2 C-34,7.6 2,9.2 38,6.6 C47,6 54,4.8 59,3.2 C53,7.2 44,9.3 32,9.4 L-24,9.4 C-39,9.4 -50,6.2 -56,2.2 Z"
            fill="url(#spaBellyWave)"
            opacity="0.92"
          />

          {/* Iconic Airbus A320/A321neo Dark Cockpit Windshield Mask */}
          <path
            d="M44,-7.8 L53.5,-5 C56.5,-4.1 58.2,-2.2 58.5,-0.5 L45.5,-0.5 C43.5,-0.5 43,-6.2 44,-7.8 Z"
            fill="#0F172A"
          />
          <path
            d="M46,-6.5 L53.5,-4.2"
            stroke="#7DD3FC"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Vietnamese National Flag next to forward cabin title */}
          <g transform="translate(-26,-7.2)">
            <rect width="7.2" height="4.8" rx="0.6" fill="#DA251D" />
            <circle cx="3.6" cy="2.4" r="1.2" fill="#FFFF00" />
          </g>

          {/* Bold Flame Scarlet "SUN PHUQUOC" Fuselage Typography */}
          <text
            x="16.5"
            y="-4.6"
            textAnchor="middle"
            fontSize="4.6"
            fontWeight="800"
            letterSpacing="0.55"
            fill="#C81E2B"
            style={{ fontFamily: 'Noto Sans, sans-serif' }}
          >
            SUN PHUQUOC
          </text>

          {/* Neat Row of A321neo Passenger Cabin Windows */}
          <g fill="#334155" opacity="0.72">
            <rect x="-32" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="-26.5" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="-21" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="-15.5" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="-10" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="-4.5" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="1" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="6.5" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="12" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="17.5" y="-1.5" width="2.6" height="3.1" rx="1" />
            <rect x="23" y="-1.5" width="2.6" height="3.1" rx="1" />
          </g>

          {/* Forward L1 Passenger Boarding Door (opens softly with warm glow) */}
          <rect
            x="29"
            y="-6.2"
            width="6.2"
            height="12"
            rx="1.5"
            fill="none"
            stroke="#64748B"
            strokeWidth="0.95"
          />
          <rect
            className="animate-pq-door-glow"
            x="29.5"
            y="-5.7"
            width="5.2"
            height="11"
            rx="1"
            fill="#FDE68A"
            stroke="#C81E2B"
            strokeWidth="0.8"
            opacity="0"
          />

          {/* Swept Foreground Wing with Authentic Scarlet/Gold Curved A321neo Sharklet */}
          <path
            d="M12,3 L-16,15.5 C-19,16.8 -18,18.6 -14.2,17.8 L22,8.5 Z"
            fill="#E2E8F0"
            stroke="#334155"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M-16,15.5 L-19.5,11.8 L-15.2,12.2 L-12.5,16.2 Z"
            fill="#C81E2B"
            stroke="#F59E0B"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />

          {/* High-bypass LEAP-1A Turbofan Engine Pod (white cowling + gold accent ring) */}
          <g transform="translate(5,10.5)">
            <rect x="-8" y="0" width="16" height="7" rx="3.4" fill="#F8FAFC" stroke="#334155" strokeWidth="0.9" />
            <ellipse cx="8" cy="3.5" rx="1.6" ry="3.3" fill="#0F172A" />
            <path d="M5.5,0.6 L5.5,6.4" stroke="#F59E0B" strokeWidth="1.2" />
            <rect x="-4.5" y="1.6" width="6" height="1.2" rx="0.6" fill="#C81E2B" opacity="0.72" />
          </g>
        </g>

        {/* === TRAVELER 1: Explorer with Flame Coral Backpack & Sun Hat === */}
        <g className="animate-pq-t1" opacity="0">
          <g className="animate-pq-walk-bob">
            <ellipse cx="0" cy="2" rx="7" ry="1.6" fill="#0F172A" opacity="0.16" />
            <g className="animate-pq-leg-b">
              <line x1="0" y1="-11" x2="0" y2="0" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
            </g>
            <g className="animate-pq-leg-a">
              <line x1="0" y1="-11" x2="0" y2="0" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
            </g>
            <rect x="-8.5" y="-23.5" width="6.5" height="11" rx="2.5" fill="#C81E2B" />
            <rect x="-7.5" y="-21.5" width="4.5" height="1.8" rx="0.8" fill="#FDE68A" />
            <rect x="-3.4" y="-24" width="6.8" height="13.5" rx="3" fill="#0F766E" />
            <g className="animate-pq-leg-b">
              <line x1="1" y1="-21" x2="5" y2="-13" stroke="#F2C099" strokeWidth="2.3" strokeLinecap="round" />
            </g>
            <circle cx="0.6" cy="-28.8" r="4.3" fill="#F2C099" />
            <path d="M-4,-31.4 Q0.6,-36 5.2,-31.4 Z" fill="#EED193" />
            <ellipse cx="0.6" cy="-31.4" rx="7.2" ry="1.5" fill="#E5C07B" />
            <rect x="-3.4" y="-32.6" width="8" height="1.2" rx="0.6" fill="#C81E2B" />
          </g>
        </g>

        {/* === TRAVELER 2: Traveler with Sunset Coral Top & Rolling Blue Suitcase === */}
        <g className="animate-pq-t2" opacity="0">
          <g className="animate-pq-walk-bob-slow">
            <ellipse cx="-4" cy="2" rx="10" ry="1.6" fill="#0F172A" opacity="0.14" />
            <g transform="translate(-14,-13)">
              <line x1="6" y1="1" x2="11" y2="-5" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
              <rect x="0" y="0" width="8.5" height="11.5" rx="1.8" fill="#0284C7" stroke="#0C4A6E" strokeWidth="0.9" />
              <line x1="2" y1="3" x2="6.5" y2="3" stroke="#FFFFFF" strokeWidth="1" opacity="0.65" />
              <circle cx="1.8" cy="12.6" r="1.4" fill="#0F172A" />
              <circle cx="6.7" cy="12.6" r="1.4" fill="#0F172A" />
            </g>
            <g className="animate-pq-leg-a-slow">
              <line x1="0" y1="-10.5" x2="0" y2="0" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <g className="animate-pq-leg-b-slow">
              <line x1="0" y1="-10.5" x2="0" y2="0" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <rect x="-3.2" y="-23" width="6.4" height="13" rx="2.8" fill="#EA580C" />
            <circle cx="0.4" cy="-27.8" r="4.1" fill="#F2C099" />
            <path d="M-3.8,-28.2 Q-3.5,-32.6 1,-32.4 Q4.8,-32.2 4.6,-28.6 Q1,-29.6 -3.8,-28.2 Z" fill="#1E293B" />
          </g>
        </g>

        {/* === TRAVELER 3: Backpacker with Emerald Pack & Camera === */}
        <g className="animate-pq-t3" opacity="0">
          <g className="animate-pq-walk-bob">
            <ellipse cx="0" cy="2" rx="6.5" ry="1.5" fill="#0F172A" opacity="0.14" />
            <g className="animate-pq-leg-b">
              <line x1="0" y1="-10" x2="0" y2="0" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="animate-pq-leg-a">
              <line x1="0" y1="-10" x2="0" y2="0" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <rect x="-8" y="-22" width="6" height="10" rx="2.2" fill="#42AE85" />
            <rect x="-3" y="-22.5" width="6.2" height="12.5" rx="2.8" fill="#0F172A" />
            <rect x="2" y="-17.5" width="4.2" height="3" rx="0.8" fill="#0EA5E9" />
            <circle cx="0.4" cy="-27.2" r="4" fill="#F2C099" />
            <path d="M-3.6,-28.8 Q0.4,-32.6 4.4,-28.8 L6.2,-28.2 L-3.6,-28.2 Z" fill="#0284C7" />
          </g>
        </g>

      </svg>
    </div>
  );
};
