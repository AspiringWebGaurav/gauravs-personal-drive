"use client";

import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, RefreshCw } from "lucide-react";
import * as React from "react";

export type SplitFieldPhase =
  | "idle"
  | "checking"
  | "denied"
  | "gathering"
  | "splitting"
  | "code"
  | "verifying"
  | "rejected"
  | "joining"
  | "done"
  | "returning";

const FIELD = 56;
const RADIUS = 10;
const DOT = 8;
const GOO = 4;

const SUCCESS = "#10b981";
const mix = (color: string, percent: number) =>
  `color-mix(in oklab, ${color} ${percent}%, transparent)`;
const EASE = [0.22, 1, 0.36, 1] as const;

const keyframes = `
@keyframes split-field-caret { 0%, 55% { opacity: 1 } 56%, 100% { opacity: 0 } }
@keyframes split-field-spin { to { transform: rotate(360deg) } }
@keyframes split-field-wave { 0%, 60%, 100% { opacity: 1 } 30% { opacity: 0.3 } }
@keyframes split-field-cue { 0%, 100% { opacity: 0.3 } 50% { opacity: 0.75 } }
`;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function Spinner() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      aria-hidden="true"
      style={{ animation: "split-field-spin 0.7s linear infinite" }}
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1.75"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Swap({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={id}
        className={className}
        initial={{ opacity: 0, y: reduced ? 0 : 5 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: { duration: reduced ? 0 : 0.2, ease: EASE },
        }}
        exit={{
          opacity: 0,
          y: reduced ? 0 : -4,
          transition: { duration: reduced ? 0 : 0.09, ease: "easeIn" },
        }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export interface SplitOtpOnlyFieldProps {
  onVerifyOtp: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onDone: () => void;
  onResendOtp?: () => Promise<boolean> | void;
  resendLabel?: string;
  resendDisabled?: boolean;
  onBack?: () => void;
  backLabel?: string;
  isDark?: boolean;
  autoSubmit?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  countdownText?: string;
  countdownExpired?: boolean;
  showCountdown?: boolean;
  externalError?: string | null;
  codeLabel?: string;
  verifyLabel?: string;
  verifyingLabel?: string;
  verifiedLabel?: string;
  length?: number;
}

/**
 * OTP-Only SplitField adaptation (gooey morphing 6-box OTP UI):
 * Starts directly in `"code"` phase with 6 gooey SVG-merged boxes.
 * Supports shake on `rejected`, wave on `verifying`, green `"Verified"` join sweep
 * on `joining`/`done`, `autoSubmit` on 6th digit, and `isDark` theme support.
 */
export function SplitOtpOnlyField({
  onVerifyOtp,
  onDone,
  onResendOtp,
  resendLabel = "Resend code",
  resendDisabled = false,
  onBack,
  backLabel = "Back",
  isDark = false,
  autoSubmit = true,
  autoFocus = true,
  disabled = false,
  countdownText = "",
  countdownExpired = false,
  showCountdown = false,
  externalError,
  codeLabel = "6-Digit Verification Code",
  verifyLabel = "Verify Code",
  verifyingLabel = "Verifying...",
  verifiedLabel = "Verified",
  length = 6,
}: SplitOtpOnlyFieldProps) {
  const n = Math.max(3, Math.min(8, Math.round(length)));
  const reduced = useReducedMotion() ?? false;
  const id = React.useId();

  const [phase, setPhaseState] = React.useState<SplitFieldPhase>("code");
  const phaseRef = React.useRef<SplitFieldPhase>("code");
  const now = (): SplitFieldPhase => phaseRef.current;
  const setPhase = (next: SplitFieldPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  };

  const [code, setCodeState] = React.useState("");
  const codeRef = React.useRef("");
  const setCode = (next: string) => {
    codeRef.current = next;
    setCodeState(next);
  };

  const [message, setMessage] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const [width, setWidth] = React.useState(328);
  const [resending, setResending] = React.useState(false);

  const track = React.useRef<HTMLDivElement>(null);
  const codeInput = React.useRef<HTMLInputElement>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const shake = () => {
    if (!reduced && track.current) {
      animate(
        track.current,
        { x: [0, -7, 6, -4, 3, 0] },
        { duration: 0.34, ease: "easeOut" }
      );
    }
  };

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const later = (ms: number, run: () => void, stay = false) => {
    const timer = setTimeout(run, reduced && !stay ? 0 : ms);
    timers.current.push(timer);
    return timer;
  };

  React.useEffect(() => () => clearTimers(), []);

  React.useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  React.useEffect(() => {
    if (autoFocus && !disabled) {
      const t = setTimeout(() => {
        codeInput.current?.focus({ preventScroll: true });
      }, 50);
      return () => clearTimeout(t);
    }
  }, [autoFocus, disabled]);

  React.useEffect(() => {
    if (externalError) {
      setMessage(externalError);
    } else if (phase === "code") {
      setMessage("");
    }
  }, [externalError, phase]);

  const split =
    phase === "code" || phase === "verifying" || phase === "rejected";
  const accepted = phase === "joining" || phase === "done";
  const busy = phase === "verifying" || accepted;
  const error = phase === "rejected";

  const gap = width / n < 44 ? 6 : 10;
  const boxWidth = Math.floor((width - (n - 1) * gap) / n);
  const inset = Math.floor((width - (n * boxWidth + (n - 1) * gap)) / 2);
  const edge = (j: number) => Math.round((j * width) / n);
  const boxLeft = (j: number) => inset + j * (boxWidth + gap);
  const digitSize = Math.max(16, Math.min(28, Math.round(boxWidth * 0.62)));

  const close = (j: number) => Math.max(0, Math.min(j, n - j) - 1) * 0.055;
  const side = (seam: number) =>
    reduced
      ? { duration: 0 }
      : phase === "joining"
        ? {
            type: "spring" as const,
            stiffness: 360,
            damping: 30,
            delay: close(seam),
          }
        : { duration: 0 };
  const boxMove = (j: number) => ({ left: side(j), right: side(j + 1) });

  const submitCode = async (digits: string) => {
    if (now() !== "code" || disabled) return;
    if (digits.length < n) {
      setMessage(`Enter the full ${n}-digit code.`);
      codeInput.current?.focus({ preventScroll: true });
      return;
    }
    if (countdownExpired) {
      setPhase("rejected");
      shake();
      setMessage("Code expired. Please request a new code.");
      later(620, () => setPhase("code"), true);
      return;
    }

    setMessage("");
    setPhase("verifying");
    let res: { ok: boolean; error?: string } = { ok: false };
    try {
      res = await onVerifyOtp(digits);
    } catch (err: unknown) {
      res = {
        ok: false,
        error: err instanceof Error ? err.message : "Verification failed.",
      };
    }
    if (now() !== "verifying") return;
    if (!res.ok) {
      setPhase("rejected");
      shake();
      setMessage(res.error || "Invalid code. Please try again.");
      later(
        620,
        () => {
          setCode("");
          setPhase("code");
          codeInput.current?.focus({ preventScroll: true });
        },
        true
      );
      return;
    }

    setPhase("joining");
    later(520, () => setPhase("done"));
    later(520 + 400, () => onDone(), true);
  };

  const typeCode = (value: string) => {
    if (now() !== "code" || disabled) return;
    const digits = value.replace(/\D/g, "").slice(0, n);
    setMessage("");
    setCode(digits);
    if (autoSubmit && digits.length === n && now() === "code") {
      void submitCode(digits);
    }
  };

  const keepCaretAtEnd = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if (!all && el.selectionStart !== el.value.length) {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  };

  const handleResendClick = async () => {
    if (
      phase !== "code" ||
      resending ||
      resendDisabled ||
      disabled ||
      !onResendOtp
    ) {
      return;
    }
    setMessage("");
    setResending(true);
    try {
      const result = await onResendOtp();
      if (result !== false) {
        setCode("");
        codeInput.current?.focus({ preventScroll: true });
      }
    } finally {
      setResending(false);
    }
  };

  const errorHex = isDark ? "#F87171" : "#EF4444";
  const ringColor = accepted
    ? SUCCESS
    : error
      ? errorHex
      : isDark
        ? "rgba(255, 255, 255, 0.24)"
        : "rgba(15, 23, 42, 0.18)";
  const wellColor = accepted
    ? mix(SUCCESS, 20)
    : isDark
      ? "rgba(255, 255, 255, 0.06)"
      : "rgba(15, 23, 42, 0.045)";
  const activeRingColor = isDark
    ? "rgba(45, 212, 191, 0.85)"
    : "hsl(var(--ring))";

  const buttonLabel =
    phase === "verifying"
      ? verifyingLabel
      : accepted
        ? verifiedLabel
        : verifyLabel;
  const spinning = phase === "verifying" || accepted;
  const submitDisabled =
    busy ||
    disabled ||
    phase === "rejected" ||
    code.length < n ||
    countdownExpired;

  return (
    <form
      noValidate
      data-phase={phase}
      onSubmit={(e) => {
        e.preventDefault();
        void submitCode(code);
      }}
      className="space-y-3"
    >
      <style>{keyframes}</style>

      {/* Label Row */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <label
          htmlFor={`${id}-code`}
          style={{ color: isDark ? "#E2E8F0" : "#334155" }}
          className="font-semibold tracking-wide"
        >
          {codeLabel}
        </label>

        {showCountdown && (
          <span
            style={{
              color: isDark ? "#94A3B8" : "#64748B",
              opacity: accepted ? 0 : 1,
            }}
            className="flex items-center gap-1.5 text-[11px] transition-opacity duration-200"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                countdownExpired ? "bg-red-500" : "bg-emerald-500 animate-pulse"
              }`}
            />
            {countdownExpired ? (
              <strong className="font-mono font-semibold text-red-500">
                Expired
              </strong>
            ) : (
              <>
                Expires in{" "}
                <strong
                  style={{ color: isDark ? "#F1F5F9" : "#0F172A" }}
                  className="font-mono font-semibold"
                >
                  {countdownText}
                </strong>
              </>
            )}
          </span>
        )}
      </div>

      {/* Gooey 6-Box Track */}
      <div ref={track} className="relative w-full" style={{ height: FIELD }}>
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter
            id={`${id}-goo`}
            x="-10%"
            y="-45%"
            width="120%"
            height="190%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation={GOO} result="soft" />
            <feColorMatrix
              in="soft"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10"
              result="shape"
            />
            <feMorphology
              in="shape"
              operator="erode"
              radius="1.5"
              result="inside"
            />
            <feComposite
              in="shape"
              in2="inside"
              operator="out"
              result="edge"
            />
            <feFlood
              style={{
                floodColor: ringColor,
                transition: "flood-color 240ms ease-out",
              }}
              result="rim-color"
            />
            <feComposite
              in="rim-color"
              in2="edge"
              operator="in"
              result="rim"
            />
            <feFlood
              style={{
                floodColor: wellColor,
                transition: "flood-color 240ms ease-out",
              }}
              result="well-color"
            />
            <feComposite
              in="well-color"
              in2="inside"
              operator="in"
              result="well"
            />
            <feMerge>
              <feMergeNode in="well" />
              <feMergeNode in="rim" />
            </feMerge>
          </filter>
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            filter: `url(#${id}-goo)${
              accepted ? ` drop-shadow(0 0 18px ${mix(SUCCESS, 42)})` : ""
            }`,
            transition: "filter 300ms ease-out",
          }}
        >
          {Array.from({ length: n }, (_, j) => {
            const lap = RADIUS + 2;
            const left = edge(j) - (j > 0 ? lap : 0);
            const right = edge(j + 1) + (j < n - 1 ? lap : 0);
            return (
              <motion.span
                key={j}
                className="absolute inset-y-0 bg-white"
                style={{ borderRadius: RADIUS }}
                initial={false}
                animate={{
                  left: split ? boxLeft(j) : left,
                  right: width - (split ? boxLeft(j) + boxWidth : right),
                }}
                transition={boxMove(j)}
              />
            );
          })}
        </div>

        {/* Green pass sweep on accepted */}
        {accepted && !reduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ borderRadius: RADIUS + 2 }}
          >
            <motion.span
              className="absolute inset-y-0 left-0 w-2/5 mix-blend-plus-lighter"
              style={{
                background: `linear-gradient(90deg, transparent, ${mix(
                  SUCCESS,
                  30
                )}, transparent)`,
              }}
              initial={{ x: -width * 0.4 }}
              animate={{ x: width }}
              transition={{
                duration: 0.75,
                delay: 0.3,
                ease: [0.4, 0, 0.2, 1],
              }}
            />
          </div>
        )}

        {/* 6-box placeholders, dots, caret, and digits */}
        {Array.from({ length: n }, (_, j) => {
          const digit = code[j];
          const here = j === Math.min(code.length, n - 1);
          const active = phase === "code" && focused && !disabled && here;
          const cue = phase === "code" && !focused && !disabled && here;
          const waiting = split && !digit && !active;
          return (
            <motion.div
              key={j}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0"
              initial={false}
              animate={{
                left: split ? boxLeft(j) : edge(j),
                right: width - (split ? boxLeft(j) + boxWidth : edge(j + 1)),
              }}
              transition={boxMove(j)}
            >
              <span
                className="absolute inset-0"
                style={{
                  borderRadius: RADIUS + 2,
                  opacity: active ? 1 : 0,
                  transition: active ? "opacity 160ms ease-out" : "none",
                  boxShadow: `inset 0 0 0 1.5px ${activeRingColor}, 0 0 0 4px ${mix(
                    activeRingColor,
                    26
                  )}`,
                }}
              />
              {cue && (
                <span
                  className="absolute inset-0"
                  style={{
                    borderRadius: RADIUS + 2,
                    boxShadow: `inset 0 0 0 1.5px ${activeRingColor}`,
                    opacity: 0.6,
                    animation: reduced
                      ? undefined
                      : "split-field-cue 1.6s ease-in-out infinite",
                  }}
                />
              )}
              <span
                className="absolute top-1/2 left-1/2 rounded-full"
                style={{
                  width: DOT,
                  height: DOT,
                  margin: -DOT / 2,
                  opacity: waiting ? 1 : 0,
                  transform: "scale(0.7)",
                  transition: reduced
                    ? "none"
                    : `background-color 500ms ease-out, transform 500ms ease-out, opacity ${
                        waiting ? "160ms ease-out 160ms" : "0ms"
                      }`,
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.34)"
                    : "rgba(15, 23, 42, 0.26)",
                }}
              />
              {active && !digit && (
                <span
                  className="absolute top-1/2 left-1/2 -mt-3.5 -ml-px h-7 w-0.5 rounded-full"
                  style={{
                    backgroundColor: activeRingColor,
                    animation: reduced
                      ? undefined
                      : "split-field-caret 1.1s step-end infinite",
                  }}
                />
              )}
              <AnimatePresence initial={false} custom={accepted}>
                {digit && split && (
                  <motion.span
                    key={digit + j}
                    custom={accepted}
                    className={`absolute inset-0 grid place-items-center leading-none font-mono font-bold tabular-nums transition-colors duration-200 ${
                      phase === "rejected"
                        ? isDark
                          ? "text-red-400"
                          : "text-red-600"
                        : isDark
                          ? "text-white"
                          : "text-slate-900"
                    }`}
                    style={{ fontSize: digitSize }}
                    variants={{
                      from: {
                        opacity: 0,
                        y: reduced ? 0 : 12,
                        scale: reduced ? 1 : 0.7,
                        filter: reduced ? "blur(0px)" : "blur(4px)",
                      },
                      shown: {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        filter: "blur(0px)",
                      },
                      gone: (join: boolean) =>
                        join && !reduced
                          ? {
                              x: width / 2 - (boxLeft(j) + boxWidth / 2),
                              opacity: 0,
                              scale: 0.3,
                              filter: "blur(3px)",
                              transition: {
                                duration: 0.3,
                                delay: Math.min(j, n - 1 - j) * 0.03,
                                ease: [0.5, 0, 0.75, 0.3],
                              },
                            }
                          : {
                              opacity: 0,
                              scale: reduced ? 1 : 0.6,
                              transition: { duration: reduced ? 0 : 0.16 },
                            },
                    }}
                    initial="from"
                    animate="shown"
                    exit="gone"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 26 }
                    }
                  >
                    <span
                      style={
                        phase === "verifying" && !reduced
                          ? {
                              animation: `split-field-wave 0.9s ease-in-out ${
                                j * 0.08
                              }s infinite`,
                            }
                          : undefined
                      }
                    >
                      {digit}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {/* Green Verified checkmark */}
        {accepted && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-base font-semibold"
            style={{ color: SUCCESS }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={
              reduced ? { duration: 0 } : { duration: 0.26, delay: 0.24, ease: EASE }
            }
          >
            <svg viewBox="0 0 16 16" className="size-[22px]" fill="none">
              <motion.path
                d="M3.2 8.4l3.1 3.1 6.5-7"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.34,
                  delay: reduced ? 0 : 0.28,
                  ease: [0.3, 0, 0.1, 1],
                }}
              />
            </svg>
            {verifiedLabel}
          </motion.div>
        )}

        {/* Hidden OTP Input */}
        <input
          ref={codeInput}
          id={`${id}-code`}
          type="text"
          name="code"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          value={code}
          disabled={disabled || busy}
          tabIndex={split ? undefined : -1}
          aria-hidden={split ? undefined : true}
          aria-invalid={phase === "rejected"}
          aria-label={codeLabel}
          onChange={(e) => typeCode(e.target.value)}
          onSelect={keepCaretAtEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent focus-visible:outline-none selection:bg-transparent selection:text-transparent ${
            split && !disabled ? "" : "pointer-events-none"
          }`}
        />
      </div>

      {/* Reserved Error Message Slot */}
      <div id={`${id}-message`} role="alert" className="min-h-5">
        <AnimatePresence initial={false}>
          {message && (
            <motion.p
              key={message}
              className={`text-[12px] leading-4 font-medium ${
                isDark ? "text-red-400" : "text-red-600"
              }`}
              initial={{ opacity: 0, y: reduced ? 0 : -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Submit Action */}
      <button
        type="submit"
        disabled={submitDisabled}
        style={{
          height: FIELD,
          backgroundColor: !submitDisabled
            ? isDark
              ? "#FFFFFF"
              : "#0F172A"
            : isDark
              ? "rgba(255, 255, 255, 0.12)"
              : "#F1F5F9",
          color: !submitDisabled
            ? isDark
              ? "#0F172A"
              : "#FFFFFF"
            : isDark
              ? "#A1A1AA"
              : "#94A3B8",
          boxShadow: !submitDisabled
            ? isDark
              ? "0 4px 16px -2px rgba(255, 255, 255, 0.2), 0 2px 6px -1px rgba(255, 255, 255, 0.1)"
              : "0 4px 16px -2px rgba(15, 23, 42, 0.25), 0 2px 6px -1px rgba(15, 23, 42, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.15)"
            : "none",
          border: !submitDisabled
            ? "none"
            : isDark
              ? "1px solid rgba(255, 255, 255, 0.1)"
              : "1px solid #E2E8F0",
        }}
        className={`flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${focusRing}`}
      >
        <Swap id={buttonLabel} className="flex items-center gap-2">
          {spinning && <Spinner />}
          <span>{buttonLabel}</span>
        </Swap>
      </button>

      {/* Footer Actions: Back & In-place Resend */}
      {(onBack || onResendOtp) && (
        <div className="flex items-center justify-between pt-1 px-1 text-xs">
          {onBack ? (
            <button
              type="button"
              disabled={phase !== "code" || disabled}
              onClick={onBack}
              style={{
                color: isDark ? "#94A3B8" : "#64748B",
                opacity: accepted ? 0 : 1,
              }}
              className="inline-flex items-center gap-1 hover:underline transition-colors cursor-pointer disabled:pointer-events-none"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span />
          )}

          {onResendOtp && (
            <button
              type="button"
              disabled={phase !== "code" || resending || resendDisabled || disabled}
              onClick={() => void handleResendClick()}
              style={{
                color: isDark ? "#C084FC" : "#7C3AED",
                opacity: accepted ? 0 : resendDisabled ? 0.5 : 1,
              }}
              className="inline-flex items-center gap-1 hover:underline font-medium transition-colors cursor-pointer disabled:pointer-events-none"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
              />
              <span>{resending ? "Sending..." : resendLabel}</span>
            </button>
          )}
        </div>
      )}
    </form>
  );
}
