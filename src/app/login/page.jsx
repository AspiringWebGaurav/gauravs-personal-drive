"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldAlert } from "lucide-react";
import { signInWithGoogle, getAuthErrorMessage } from "@/lib/auth";
import { useAuth, useRedirectIfAuthenticated } from "@/components/providers/AuthProvider";
import { CosmicLoginShell } from "@/components/gpd-ui/CosmicLoginShell";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import { SpecialOtpGate } from "@/components/gpd-ui/SpecialOtpGate";

function LoginContent() {
  const { user } = useRedirectIfAuthenticated();
  const {
    specialOtpRequired,
    pendingEmail,
    submitSpecialOtp,
    completeSpecialOtp,
    cancelSpecialOtp,
  } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [optimisticOtpEmail, setOptimisticOtpEmail] = useState(null);
  const [error, setError] = useState(null);
  const router = useRouter();

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSigningIn(true);

    try {
      const result = await signInWithGoogle();
      if (result?.success) {
        const signedInEmail = result.user?.email?.trim().toLowerCase();
        if (signedInEmail === "gauravpatil9262@gmail.com") {
          const redirect =
            new URLSearchParams(window.location.search).get("redirect") ||
            "/dashboard";
          router.replace(redirect);
        } else if (signedInEmail) {
          setOptimisticOtpEmail(signedInEmail);
          try {
            window.localStorage.setItem("gpd_auth_hint", "0");
            window.localStorage.setItem("gpd_otp_pending", signedInEmail);
            document.documentElement.dataset.authHint = "0";
            document.documentElement.dataset.otpPending = "1";
          } catch {}
        }
      } else {
        setError(result?.error || "Failed to sign in. Please try again.");
      }
    } catch (err) {
      setError(
        err?.code
          ? getAuthErrorMessage(err.code)
          : "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  if (specialOtpRequired || optimisticOtpEmail) {
    return (
      <div data-gpd-login-screen="">
        <CosmicLoginShell badgeLabel="OTP required">
          <SpecialOtpGate
            email={pendingEmail || optimisticOtpEmail}
            onVerify={submitSpecialOtp}
            onDone={completeSpecialOtp}
            onCancel={async () => {
              setOptimisticOtpEmail(null);
              await cancelSpecialOtp();
            }}
          />
        </CosmicLoginShell>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-dvh w-full bg-[var(--bg,#030308)]">
        <GpdLogo variant="fullscreen" label="Opening drive..." />
      </div>
    );
  }

  return (
    <div data-gpd-login-screen="" data-gpd-signin-card="">
      <CosmicLoginShell badgeLabel="Private workspace">
        <div className="space-y-5 text-left">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
              Sign in to GPD Console
            </h1>
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-200 backdrop-blur-md"
            >
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
              <span className="leading-relaxed">{error}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSigningIn}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-xs font-semibold tracking-tight text-[#09090b] shadow-[0_8px_30px_rgba(255,255,255,0.12)] transition-all hover:bg-zinc-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
          >
            {isSigningIn ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </CosmicLoginShell>
    </div>
  );
}

export default function LoginPage() {
  return <LoginContent />;
}
