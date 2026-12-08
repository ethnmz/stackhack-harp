import { ArrowLeft, ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Navigate } from "react-router";
import { createCode } from "supertokens-auth-react/recipe/passwordless";
import { useSessionContext } from "supertokens-auth-react/recipe/session";
import { redirectToThirdPartyLogin } from "supertokens-auth-react/recipe/thirdparty";

import googleIcon from "@/assets/google_icon.webp";
import mark from "@/assets/stackhack-mark.webp";
import { Button } from "@/components/ui/button";
import { isGoogleAuthEnabled } from "@/shared/auth";
import { checkEmailAuthMethod } from "@/shared/lib/api";

import { fetchLegalConfig } from "./api";
import { SkyBackdrop } from "./components/SkyBackdrop";
import type { LegalConfig } from "./types";

type LoginState = "email" | "sending" | "sent" | "error";

const SITE_URL = "https://sh27.tamucolorstack.com";

const BUTTON =
  "h-14 w-full rounded-full text-[15px] font-bold tracking-[0.02em] focus-visible:ring-2 focus-visible:ring-[#f0a500] focus-visible:ring-offset-2";

const LEGAL_LINK = "font-medium text-[#6b0000] underline underline-offset-2";

// StackHack sky behind a single cream card, matching the marketing site.
export function StackHackShell({ children }: { children: ReactNode }) {
  return (
    <main className="font-satoshi relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-20 pb-12 text-[#3a0000] sm:px-8">
      <SkyBackdrop plain />
      <a
        href={SITE_URL}
        aria-label="Back to StackHack"
        className="card-enter group absolute top-6 left-5 flex size-11 items-center justify-center rounded-full bg-white text-[#6b0000] shadow-[0_4px_0_#d9cbb6] transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#f0a500] focus-visible:outline-none sm:left-8"
      >
        <ArrowLeft
          aria-hidden
          strokeWidth={2.5}
          className="size-5 transition-transform group-hover:-translate-x-0.5"
        />
      </a>

      <div className="card-enter flex w-full max-w-[520px] flex-col items-center gap-6">
        <div className="flex items-center gap-3">
          <img src={mark} alt="" aria-hidden className="w-[56px]" />
          <span className="font-sage text-[34px] leading-none text-[#6b0000] uppercase">
            Stack<span className="text-[#f0a500]">Hack</span>
          </span>
        </div>

        <div className="w-full rounded-[28px] bg-[#fbf4e8] px-7 py-10 text-center shadow-[0_10px_0_#d9cbb6,0_30px_50px_-20px_rgba(58,0,0,0.45)] sm:px-12 sm:py-12">
          {children}
        </div>

        <a
          href="https://github.com/hackutd/harp"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.08em] text-[#3a0000]/70 uppercase hover:text-[#3a0000]"
        >
          Powered by HARP
          <ArrowUpRight aria-hidden className="size-3" />
        </a>
      </div>
    </main>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 text-[12px] font-bold tracking-[0.16em] text-[#c98200] uppercase">
      {children}
    </p>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-sage text-[clamp(2rem,8vw,2.75rem)] text-balance leading-[0.95] text-[#6b0000] uppercase">
      {children}
    </h1>
  );
}

export default function Login() {
  const session = useSessionContext();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<LoginState>("email");
  const [error, setError] = useState("");
  const [legal, setLegal] = useState<LegalConfig | null>(null);

  // Must run before the redirect below — hooks cannot sit after an early return.
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const res = await fetchLegalConfig(controller.signal);
      if (controller.signal.aborted) return;
      if (res.status === 200 && res.data) {
        setLegal(res.data);
      }
      // Deliberately silent: an operator that has published no policies should
      // not greet every visitor with an error toast on the sign-in screen.
    }
    load();
    return () => controller.abort();
  }, []);

  // Redirect if already logged in
  if (!session.loading && session.doesSessionExist) {
    return <Navigate to="/app" replace />;
  }

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");

    // Check if email exists with different auth method
    const checkRes = await checkEmailAuthMethod(email);
    if (checkRes.status === 200 && checkRes.data?.exists) {
      if (checkRes.data.auth_method === "google") {
        setState("error");
        setError(
          "This email is registered with Google. Please use the Google sign-in option instead.",
        );
        return;
      }
    }

    try {
      const response = await createCode({ email });

      if (response.status === "OK") {
        setState("sent");
      } else {
        setState("error");
        setError("Failed to send magic link. Please try again.");
      }
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  // No pre-check against the typed email: it need not match the Google account
  // the user picks. The backend rejects a mismatch using Google's own email.
  const handleGoogleLogin = async () => {
    try {
      await redirectToThirdPartyLogin({ thirdPartyId: "google" });
    } catch (err) {
      setState("error");
      setError(
        err instanceof Error ? err.message : "Failed to initiate Google login",
      );
    }
  };

  const handleReset = () => {
    setState("email");
    setError("");
  };

  // Email sent confirmation screen
  if (state === "sent") {
    return (
      <StackHackShell>
        <Mail aria-hidden className="mx-auto size-7 text-[#f0a500]" />
        <div className="mt-6">
          <Eyebrow>Link sent</Eyebrow>
          <Heading>Check your inbox</Heading>
          <p className="mt-4 text-[16px] leading-[1.7] text-[#3a0000]/75">
            We sent a secure sign-in link to{" "}
            <span className="font-bold break-all text-[#6b0000]">{email}</span>.
            Open it within 15 minutes to enter the hacker portal.
          </p>
        </div>

        <Button
          type="button"
          className={`${BUTTON} mt-8 border-2 border-[#6b0000] bg-white text-[#6b0000] hover:bg-[#fff8ed]`}
          onClick={handleReset}
        >
          Use a different email
        </Button>
      </StackHackShell>
    );
  }

  // Email input form
  return (
    <StackHackShell>
      <Heading>Register or sign in</Heading>
      <p className="mx-auto mt-4 max-w-[340px] text-[16px] leading-[1.6] text-[#3a0000]/75">
        Sign in or create your hacker account with a secure magic link.
      </p>

      {state === "error" && error && (
        <p
          role="alert"
          className="mt-6 rounded-[12px] border-l-4 text-left border-[#b3261e] bg-[#b3261e]/10 px-4 py-3 text-[14px] leading-[1.6] text-[#7a1a14]"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleEmailSubmit} className="mt-8">
        <label
          htmlFor="email"
          className="block text-[12px] font-bold tracking-[0.1em] text-[#3a0000]/70 uppercase"
        >
          Email address
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={state === "sending"}
          className="mt-2 block h-14 w-full rounded-[14px] text-left border-2 border-[#e3d6c3] bg-white px-4 text-[16px] text-[#3a0000] caret-[#6b0000] transition-colors placeholder:text-[#3a0000]/35 hover:border-[#cdbb9f] focus:border-[#f0a500] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Button
          type="submit"
          className={`${BUTTON} group mt-6 bg-[#6b0000] text-[#fbf4e8] shadow-[0_5px_0_#3a0000] hover:bg-[#8e1a12]`}
          disabled={!email}
          loading={state === "sending"}
        >
          {state === "sending" ? "Sending magic link..." : "Send magic link"}
          {state !== "sending" && (
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          )}
        </Button>
      </form>

      {isGoogleAuthEnabled && (
        <>
          <div className="my-5 flex items-center gap-4 text-[12px] font-bold tracking-[0.1em] text-[#3a0000]/40 uppercase">
            <span className="h-px flex-1 bg-[#3a0000]/15" />
            or
            <span className="h-px flex-1 bg-[#3a0000]/15" />
          </div>
          <Button
            type="button"
            className={`${BUTTON} border-2 border-[#e3d6c3] bg-white text-[#3a0000] hover:bg-[#fff8ed]`}
            onClick={handleGoogleLogin}
          >
            <img src={googleIcon} alt="" className="size-4" />
            Continue with Google
          </Button>
        </>
      )}

      {(legal?.terms_url || legal?.privacy_policy_url) && (
        <p className="mt-8 text-[13px] leading-[1.6] text-[#3a0000]/60">
          By continuing, you agree to our{" "}
          {legal?.terms_url && (
            <a href={legal.terms_url} target="_blank" rel="noreferrer" className={LEGAL_LINK}>
              Terms of Service
            </a>
          )}
          {legal?.terms_url && legal?.privacy_policy_url && " and "}
          {legal?.privacy_policy_url && (
            <a href={legal.privacy_policy_url} target="_blank" rel="noreferrer" className={LEGAL_LINK}>
              Privacy Policy
            </a>
          )}
          .
        </p>
      )}
    </StackHackShell>
  );
}
