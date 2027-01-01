import type { CSSProperties } from "react";

const STAR_POINTS: Array<{
  x: number;
  y: number;
  s: number;
  o: number;
  d: number;
}> = [
  { x: 7, y: 14, s: 2, o: 0.72, d: 0 },
  { x: 14, y: 31, s: 1.5, o: 0.45, d: 1.1 },
  { x: 22, y: 11, s: 1, o: 0.5, d: 2.4 },
  { x: 29, y: 24, s: 2, o: 0.35, d: 0.7 },
  { x: 38, y: 16, s: 1.5, o: 0.55, d: 3.1 },
  { x: 47, y: 9, s: 1, o: 0.4, d: 1.8 },
  { x: 58, y: 18, s: 2, o: 0.65, d: 0.4 },
  { x: 66, y: 12, s: 1.5, o: 0.42, d: 2.7 },
  { x: 77, y: 22, s: 1.5, o: 0.58, d: 1.5 },
  { x: 86, y: 10, s: 2, o: 0.7, d: 3.6 },
  { x: 92, y: 27, s: 1, o: 0.45, d: 0.9 },
  { x: 11, y: 66, s: 1.5, o: 0.5, d: 2.1 },
  { x: 19, y: 81, s: 2, o: 0.6, d: 0.3 },
  { x: 31, y: 74, s: 1, o: 0.38, d: 3.2 },
  { x: 44, y: 86, s: 1.5, o: 0.48, d: 1.3 },
  { x: 54, y: 78, s: 1, o: 0.35, d: 2.8 },
  { x: 69, y: 84, s: 2, o: 0.52, d: 0.6 },
  { x: 81, y: 71, s: 1.5, o: 0.45, d: 1.9 },
  { x: 90, y: 88, s: 1.5, o: 0.55, d: 3.4 },
  { x: 95, y: 62, s: 1, o: 0.4, d: 2.2 },
  { x: 5, y: 48, s: 1.5, o: 0.42, d: 1.4 },
  { x: 93, y: 44, s: 1.5, o: 0.48, d: 2.9 },
  { x: 25, y: 52, s: 1, o: 0.32, d: 0.8 },
  { x: 74, y: 56, s: 1, o: 0.36, d: 3.7 },
];

/**
 * Near-0KB pure-CSS cosmic backdrop matching TemporalLoom's palette.
 * Instant first paint before TemporalLoom finishes idle-mounting.
 */
export function CosmicPoster({
  dimmed = false,
  animated = true,
}: {
  dimmed?: boolean;
  animated?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030308] transition-opacity duration-700 ${
        dimmed ? "opacity-0" : "opacity-100"
      }`}
    >
      <div
        className={`absolute -inset-[6%] ${animated ? "gd-nebula-drift" : ""}`}
        style={{
          background: [
            "radial-gradient(70% 58% at 14% 48%, rgba(164, 61, 255, 0.34) 0%, rgba(255, 63, 174, 0.14) 42%, transparent 72%)",
            "radial-gradient(56% 50% at 86% 42%, rgba(47, 224, 255, 0.2) 0%, rgba(58, 162, 255, 0.08) 45%, transparent 74%)",
            "radial-gradient(46% 32% at 48% 50%, rgba(255, 138, 44, 0.34) 0%, rgba(255, 190, 69, 0.16) 38%, transparent 70%)",
            "radial-gradient(90% 70% at 50% 100%, rgba(75, 43, 255, 0.22) 0%, transparent 65%)",
          ].join(", "),
        }}
      />

      <div
        className={`absolute left-1/2 top-1/2 h-[140vh] w-[4px] -translate-x-1/2 -translate-y-1/2 opacity-80 blur-[1px] sm:h-[4px] sm:w-[140vw] ${
          animated ? "gd-beam-pulse" : ""
        }`}
        style={{
          background:
            "linear-gradient(135deg, transparent 0%, rgba(164,61,255,0.55) 18%, rgba(255,63,174,0.65) 32%, rgba(255,190,69,0.82) 48%, rgba(255,243,223,0.95) 50%, rgba(47,224,255,0.65) 68%, rgba(67,99,255,0.48) 84%, transparent 100%)",
        }}
      />
      <div
        className="absolute left-1/2 top-1/2 h-[150px] w-[112vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-[56px] sm:h-[190px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(164,61,255,0.34) 0%, rgba(255,90,42,0.36) 44%, rgba(255,226,122,0.3) 52%, rgba(47,224,255,0.28) 80%, transparent 100%)",
        }}
      />

      <div className="absolute inset-0">
        {STAR_POINTS.map((star, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full bg-white ${animated ? "gd-star" : ""}`}
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.s}px`,
                height: `${star.s}px`,
                opacity: star.o,
                animationDelay: `${star.d}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
