import { YGGDRASIL_REALMS } from "@/config/realmVisuals";

interface WorldTreeProps {
  activeRealmId: string | null;
  highlightedRealmIds: Set<string>;
}

/**
 * Massive organic SVG World Tree spanning all Nine Realms (9 Shrishti Clubs).
 * 1440 x 5400 viewBox with twisted bark trunk, secondary limbs, roots,
 * and animated Odinforce golden + electric-blue energy channels.
 */
export function WorldTree({ activeRealmId, highlightedRealmIds }: WorldTreeProps) {
  return (
    <svg
      viewBox="0 0 1440 5400"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      <defs>
        <linearGradient id="yg-trunk-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#12061f" />
          <stop offset="22%" stopColor="#26103d" />
          <stop offset="48%" stopColor="#1a0b2c" />
          <stop offset="76%" stopColor="#2e1549" />
          <stop offset="100%" stopColor="#0f051a" />
        </linearGradient>

        <linearGradient id="yg-energy-gold" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#B78B42" stopOpacity="0.4" />
          <stop offset="50%" stopColor="#FFD166" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFF5D6" stopOpacity="1" />
        </linearGradient>

        <linearGradient id="yg-energy-blue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00CFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E8FAFF" stopOpacity="0.45" />
        </linearGradient>

        <filter id="yg-glow-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="yg-glow-strong" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="14" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Atmospheric canopy / nexus / roots glows */}
      <ellipse cx="720" cy="520" rx="580" ry="380" fill="rgba(96, 37, 165, 0.14)" />
      <ellipse cx="720" cy="2760" rx="480" ry="440" fill="rgba(0, 207, 255, 0.06)" />
      <ellipse cx="720" cy="4920" rx="660" ry="360" fill="rgba(168, 85, 247, 0.09)" />

      {/* Secondary depth limbs */}
      <g opacity="0.4" stroke="#1e0d33" fill="none" strokeLinecap="round">
        <path d="M 690 780 C 520 620, 310 510, 90 440" strokeWidth="26" />
        <path d="M 750 760 C 920 590, 1140 490, 1360 410" strokeWidth="28" />
        <path d="M 680 1620 C 460 1440, 260 1340, 40 1280" strokeWidth="22" />
        <path d="M 760 2480 C 980 2350, 1200 2260, 1410 2200" strokeWidth="22" />
        <path d="M 675 3380 C 450 3520, 220 3660, 30 3780" strokeWidth="24" />
        <path d="M 765 4260 C 980 4400, 1220 4530, 1420 4640" strokeWidth="24" />
      </g>

      {/* Main massive twisted Yggdrasil trunk */}
      <path
        d="M 640 80
           C 658 460, 622 860, 648 1240
           C 618 1580, 598 1960, 634 2340
           C 610 2640, 588 2940, 608 3260
           C 582 3620, 554 3980, 515 4360
           C 462 4720, 355 5040, 180 5360
           L 340 5360
           C 468 5080, 552 4800, 616 4520
           C 650 4780, 658 5060, 648 5380
           L 792 5380
           C 782 5060, 790 4780, 824 4520
           C 888 4800, 972 5080, 1100 5360
           L 1260 5360
           C 1085 5040, 978 4720, 925 4360
           C 886 3980, 858 3620, 832 3260
           C 852 2940, 830 2640, 806 2340
           C 842 1960, 822 1580, 792 1240
           C 818 860, 782 460, 800 80 Z"
        fill="url(#yg-trunk-grad)"
        stroke="rgba(183, 139, 66, 0.28)"
        strokeWidth="2"
      />

      {/* Twisting bark highlights */}
      <g fill="none" stroke="rgba(255, 209, 102, 0.14)" strokeWidth="2.5" strokeLinecap="round">
        <path d="M 675 260 C 702 820, 658 1340, 694 1920 C 724 2460, 672 2980, 698 3580 C 722 4140, 642 4620, 552 5200" />
        <path d="M 762 240 C 734 800, 774 1360, 742 1940 C 716 2480, 768 3020, 740 3620 C 718 4180, 796 4680, 882 5220" />
        <path d="M 720 380 C 712 1180, 738 1960, 720 2780 C 702 3580, 728 4380, 720 5260" stroke="rgba(0, 207, 255, 0.18)" strokeWidth="2" />
      </g>

      {/* Rising Odinforce spine energy */}
      <path
        d="M 720 5240 C 704 4540, 742 3840, 720 3100 C 698 2380, 744 1660, 720 960 C 708 660, 732 480, 720 220"
        fill="none"
        stroke="url(#yg-energy-gold)"
        strokeWidth="5"
        opacity="0.32"
        filter="url(#yg-glow-soft)"
      />
      <path
        d="M 720 5240 C 704 4540, 742 3840, 720 3100 C 698 2380, 744 1660, 720 960 C 708 660, 732 480, 720 220"
        fill="none"
        stroke="#FFD166"
        strokeWidth="4"
        className="yg-energy-stream"
        filter="url(#yg-glow-strong)"
      />
      <path
        d="M 702 5120 C 682 4360, 756 3640, 718 2860 C 682 2120, 752 1380, 720 380"
        fill="none"
        stroke="url(#yg-energy-blue)"
        strokeWidth="2.5"
        className="yg-energy-stream--blue"
      />

      {/* Organic branches to all Nine Realms */}
      {YGGDRASIL_REALMS.map((realm) => {
        if (!realm.branchPath) return null;
        const isActive =
          activeRealmId === realm.id || highlightedRealmIds.has(realm.id);

        return (
          <g key={realm.id}>
            <path
              d={realm.branchPath}
              fill="none"
              stroke="#1f0d36"
              strokeWidth={realm.id === "midgard" ? 18 : 34}
              strokeLinecap="round"
            />
            <path
              d={realm.branchPath}
              fill="none"
              stroke="rgba(183, 139, 66, 0.22)"
              strokeWidth={realm.id === "midgard" ? 2 : 3}
              strokeLinecap="round"
            />
            <path
              d={realm.branchPath}
              fill="none"
              stroke={realm.primaryColor}
              strokeWidth={isActive ? 5 : 2.5}
              opacity={isActive ? 0.92 : 0.35}
              strokeLinecap="round"
              filter="url(#yg-glow-soft)"
            />
            <path
              d={realm.branchPath}
              fill="none"
              stroke={isActive ? "#E8FAFF" : realm.primaryColor}
              strokeWidth={isActive ? 3.5 : 2}
              strokeLinecap="round"
              className={isActive ? "yg-energy-stream--fast" : "yg-energy-stream"}
            />
          </g>
        );
      })}
    </svg>
  );
}
