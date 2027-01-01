"use client";

import { useId } from "react";
import { AnimatePresence, motion } from "framer-motion";

export type GpdLogoVariant = "mark" | "loader" | "fullscreen";

export interface GpdLogoProps {
  /**
   * "mark"       -> Locked brand monogram SVG (headers, sidebars, auth badges).
   * "loader"     -> Pure centered animated brand loader inside any route/section.
   * "fullscreen" -> Pure centered animated brand overlay across full viewport.
   */
  variant?: GpdLogoVariant;
  /** Fixed pixel size for variant="mark". Ignored when fluid is true. */
  size?: number;
  /** Enable slow GPU-accelerated brand animation (honors prefers-reduced-motion). */
  animated?: boolean;
  /** Scale fluidly across 320px phones, tablets, desktops, and short landscape screens. */
  fluid?: boolean;
  /** Compact inline sizing when variant="loader" is used inside cards/panels. */
  compact?: boolean;
  /** Controls visibility when variant="fullscreen". */
  open?: boolean;
  /** Accessible status label announced to screen readers in loader/fullscreen modes. */
  label?: string;
  className?: string;
}

/**
 * Single centralized GPD brand logo & loader component.
 * - Squircle vault base with folded drive prism and animated teal/cyan/indigo 'D' stroke.
 * - Fully responsive across 320px–1440px+ and short landscape viewports.
 * - Honors prefers-reduced-motion.
 */
export function GpdLogo({
  variant = "mark",
  size = 40,
  animated = true,
  fluid = false,
  compact = false,
  open = true,
  label = "Loading...",
  className = "",
}: GpdLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `gpd-bg-${uid}`;
  const borderId = `gpd-border-${uid}`;
  const dId = `gpd-d-${uid}`;
  const foldId = `gpd-fold-${uid}`;
  const glowId = `gpd-glow-${uid}`;

  const isFluid = variant !== "mark" || fluid;
  const sizingClass = isFluid
    ? compact
      ? "aspect-square h-auto w-[clamp(36px,10vw,52px)] max-h-[20dvh] max-w-[26vw]"
      : "aspect-square h-auto w-[clamp(52px,14vw,84px)] max-h-[30dvh] max-w-[30vw]"
    : "";

  const svg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={isFluid ? undefined : size}
      height={isFluid ? undefined : size}
      role="img"
      aria-label="Gaurav Personal Drive logo"
      className={`shrink-0 select-none ${sizingClass} ${
        animated ? "gpd-logo-float" : ""
      } ${variant === "mark" ? className : ""}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#071117" />
          <stop offset="50%" stopColor="#0d1b26" />
          <stop offset="100%" stopColor="#132238" />
        </linearGradient>

        <linearGradient id={borderId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.24)" />
          <stop offset="50%" stopColor="rgba(20, 184, 166, 0.48)" />
          <stop offset="100%" stopColor="rgba(56, 189, 248, 0.14)" />
        </linearGradient>

        <linearGradient id={dId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0fb9b1" />
          <stop offset="48%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>

        <linearGradient id={foldId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>

        <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="24" result="blur" />
        </filter>
      </defs>

      {/* Squircle Base */}
      <rect
        x="20"
        y="20"
        width="472"
        height="472"
        rx="116"
        fill={`url(#${bgId})`}
        stroke={`url(#${borderId})`}
        strokeWidth="4"
      />

      {/* Ambient Glow */}
      <circle
        cx="256"
        cy="256"
        r="140"
        fill="#0fb9b1"
        opacity="0.2"
        filter={`url(#${glowId})`}
        className={animated ? "gpd-logo-glow" : ""}
      />

      {/* Drive Vault Frame */}
      <rect
        x="110"
        y="108"
        width="292"
        height="296"
        rx="34"
        fill="rgba(255, 255, 255, 0.03)"
        stroke="rgba(255, 255, 255, 0.09)"
        strokeWidth="2"
      />

      {/* Folded Drive Tab Corner */}
      <path
        d="M 328 108 L 402 182 L 356 182 C 340 182, 328 170, 328 154 Z"
        fill={`url(#${foldId})`}
        opacity="0.92"
      />
      <path
        d="M 328 108 L 402 182"
        stroke="rgba(255, 255, 255, 0.35)"
        strokeWidth="2"
      />

      {/* Central Drive 'D' Monogram */}
      <path
        d="M 192 178
           L 254 178
           C 316 178, 344 214, 344 256
           C 344 298, 316 334, 254 334
           L 192 334
           Z"
        fill="none"
        stroke={`url(#${dId})`}
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? "gpd-logo-stroke" : ""}
      />

      {/* Status Node Spark */}
      <circle
        cx="256"
        cy="256"
        r="16"
        fill="#5eead4"
        opacity="0.32"
        className={animated ? "gpd-logo-spark" : ""}
        style={{ transformOrigin: "256px 256px" }}
      />
      <circle cx="256" cy="256" r="7" fill="#e6fffa" opacity="0.9" />
    </svg>
  );

  if (variant === "mark") {
    return svg;
  }

  if (variant === "loader") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`flex min-h-[160px] w-full flex-1 flex-col items-center justify-center p-4 ${className}`}
      >
        {svg}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`gpd-frost-overlay fixed inset-0 z-[100] flex min-h-dvh w-full items-center justify-center p-6 ${className}`}
        >
          {svg}
          <span className="sr-only">{label}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
