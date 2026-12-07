import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { consumeCode } from "supertokens-auth-react/recipe/passwordless";

import { AuthFlowSkeleton } from "@/components/AuthFlowSkeleton";
import { Button } from "@/components/ui/button";

import { Eyebrow, Heading, StackHackShell } from "./LoginPage";

type VerifyStatus =
  | "ready"
  | "verifying"
  | "success"
  | "expired"
  | "invalid"
  | "error";

type Failure = Exclude<VerifyStatus, "ready" | "verifying" | "success">;

const FAILURE_TITLES: Record<Failure, string> = {
  expired: "Link expired",
  invalid: "Invalid link",
  error: "Sign-in failed",
};

const BUTTON =
  "h-14 w-full rounded-full text-[15px] font-bold tracking-[0.02em] focus-visible:ring-2 focus-visible:ring-[#f0a500] focus-visible:ring-offset-2";

export default function AuthVerify() {
  // Wait for a click before using the one-time link. Email security scanners
  // (e.g. Microsoft Defender on tamu.edu) open links in a headless browser and
  // would otherwise burn the code before the hacker ever sees it.
  const [status, setStatus] = useState<VerifyStatus>("ready");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const verify = async () => {
    setStatus("verifying");
    try {
      const response = await consumeCode();

      if (response.status === "OK") {
        setStatus("success");
        // Redirect to callback to fetch user and route appropriately
        navigate("/auth/callback", { replace: true });
      } else if (response.status === "INCORRECT_USER_INPUT_CODE_ERROR") {
        setStatus("invalid");
        setError("This link is invalid. Request a new one to sign in.");
      } else if (response.status === "EXPIRED_USER_INPUT_CODE_ERROR") {
        setStatus("expired");
        setError("This link has expired. Request a new one to sign in.");
      } else if (response.status === "RESTART_FLOW_ERROR") {
        setStatus("expired");
        setError(
          "This link was already used or has expired. Request a new one to sign in.",
        );
      } else {
        setStatus("error");
        setError("Something went wrong. Request a new link to try again.");
      }
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Failed to verify link.");
    }
  };

  // "success" redirects on the same tick, so it keeps the loading state rather
  // than flashing a failure panel with nothing to report.
  if (status === "verifying" || status === "success") {
    return <AuthFlowSkeleton />;
  }

  if (status === "ready") {
    return (
      <StackHackShell>
        <Eyebrow>Magic link</Eyebrow>
        <Heading>Almost in</Heading>
        <p className="mx-auto mt-4 max-w-[340px] text-[16px] leading-[1.6] text-[#3a0000]/75">
          Tap below to finish signing in to the StackHack portal.
        </p>
        <Button
          className={`${BUTTON} group mt-8 bg-[#6b0000] text-[#fbf4e8] shadow-[0_5px_0_#3a0000] hover:bg-[#8e1a12]`}
          onClick={verify}
        >
          Continue sign in
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </Button>
      </StackHackShell>
    );
  }

  return (
    <StackHackShell>
      <Eyebrow>Magic link</Eyebrow>
      <Heading>{FAILURE_TITLES[status]}</Heading>
      <div
        role="alert"
        className="mt-6 rounded-[12px] border-l-4 border-[#b3261e] bg-[#b3261e]/10 px-4 py-3 text-left text-[14px] leading-[1.6] text-[#7a1a14]"
      >
        {error}
      </div>
      <Button
        className={`${BUTTON} mt-8 bg-[#6b0000] text-[#fbf4e8] shadow-[0_5px_0_#3a0000] hover:bg-[#8e1a12]`}
        onClick={() => navigate("/")}
      >
        Request a new link
      </Button>
    </StackHackShell>
  );
}
