"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { SplitOtpOnlyField } from "@/components/ui/split-field";

interface SpecialOtpGateProps {
  email: string | null;
  onVerify: (otp: string) => Promise<{ ok: boolean; error?: string }>;
  onDone: () => void;
  onCancel: () => Promise<void>;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) {
    return `${days}d ${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SpecialOtpGate({
  email,
  onVerify,
  onDone,
  onCancel,
}: SpecialOtpGateProps) {
  const { otpAttemptsRemaining, otpMaxAttempts, otpLockedUntil, otpClockOffsetMs } = useAuth();
  const [cancelling, setCancelling] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const remainingMs = otpLockedUntil
    ? Math.max(0, otpLockedUntil - (nowMs + otpClockOffsetMs))
    : 0;
  const isLocked = remainingMs > 0;

  useEffect(() => {
    if (!otpLockedUntil) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (otpLockedUntil <= current) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpLockedUntil]);

  const handleCancel = async () => {
    setCancelling(true);
    await onCancel();
    setCancelling(false);
  };

  const lockBanner = isLocked
    ? "Verification is paused until the lockout timer ends."
    : null;

  return (
    <div className="space-y-5 text-left">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
            {isLocked ? (
              <Lock className="h-5 w-5 text-red-300" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${
              isLocked
                ? "border-red-400/35 bg-red-950/60 text-red-200"
                : otpAttemptsRemaining <= 1
                  ? "border-red-400/35 bg-red-950/50 text-red-200"
                  : otpAttemptsRemaining < otpMaxAttempts
                    ? "border-amber-400/35 bg-amber-950/50 text-amber-200"
                    : "border-white/15 bg-white/[0.06] text-zinc-200"
            }`}
          >
            {isLocked
              ? `Locked · ${formatRemaining(remainingMs)}`
              : `${otpAttemptsRemaining}/${otpMaxAttempts} attempt${
                  otpAttemptsRemaining === 1 ? "" : "s"
                } left`}
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {isLocked ? "Access temporarily locked" : "Gaurav's special OTP required"}
        </h1>
        <p className="text-xs leading-relaxed text-zinc-300">
          {isLocked ? (
            <>
              Too many invalid OTP attempts for{" "}
              {email ? (
                <span className="font-medium text-white break-words">{email}</span>
              ) : (
                "this account"
              )}
              . Please wait until the timer ends before trying again.
            </>
          ) : (
            <>
              This drive is private.{" "}
              {email ? (
                <span className="font-medium text-white break-words">{email}</span>
              ) : (
                "This account"
              )}{" "}
              needs a 6-digit permission OTP issued by Gaurav to sign in.
            </>
          )}
        </p>
      </div>

      <SplitOtpOnlyField
        onVerifyOtp={onVerify}
        onDone={onDone}
        isDark={true}
        autoSubmit={true}
        autoFocus={!isLocked}
        disabled={cancelling || isLocked}
        externalError={lockBanner}
        showCountdown={false}
        codeLabel="6-digit permission OTP"
        verifyLabel={isLocked ? "Temporarily Locked" : "Verify Permission OTP →"}
        verifyingLabel="Verifying OTP..."
        verifiedLabel="Verified"
        length={6}
      />

      <button
        type="button"
        onClick={handleCancel}
        disabled={cancelling}
        className="inline-flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 disabled:opacity-50 cursor-pointer"
      >
        {cancelling ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LogOut className="h-3.5 w-3.5" />
        )}
        <span>Use another account</span>
      </button>
    </div>
  );
}
