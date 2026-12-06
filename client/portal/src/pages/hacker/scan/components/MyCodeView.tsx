import { WalletCards } from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import Session from "supertokens-auth-react/recipe/session";

import { cn } from "@/shared/lib/utils";
import { useUserStore } from "@/shared/stores";

import { HackerQR } from "../../components/HackerQR";
import { LanyardBadge } from "./LanyardBadge";
import { fetchHackathonConfig } from "../../dashboard/api";
import { APPLE_WALLET_PASS_URL, getAppleWalletStatus } from "../api";

function isIOS(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  return /iPhone|iPod/.test(navigator.userAgent);
}

interface MyCodeViewProps {
  className?: string;
}

export function MyCodeView({ className }: MyCodeViewProps) {
  const { user } = useUserStore();
  const [eventName, setEventName] = useState("StackHack");

  useEffect(() => {
    const controller = new AbortController();
    void fetchHackathonConfig(controller.signal).then((res) => {
      if (res.status === 200 && res.data?.hackathon_name) {
        setEventName(res.data.hackathon_name);
      }
    });
    return () => controller.abort();
  }, []);
  const [walletAvailableForUser, setWalletAvailableForUser] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!user?.id || !isIOS()) return;

    const controller = new AbortController();
    void getAppleWalletStatus(controller.signal).then((response) => {
      if (response.status === 200 && response.data?.available) {
        setWalletAvailableForUser(user.id);
      }
    });

    return () => controller.abort();
  }, [user?.id]);

  // Anchor navigations bypass the SuperTokens fetch interceptor, so an
  // expired access token would return a JSON error instead of a pass.
  // Refresh the session first, then navigate.
  const handleAddToWallet = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    try {
      if (await Session.attemptRefreshingSession()) {
        window.location.assign(APPLE_WALLET_PASS_URL);
      } else {
        toast.error("Your session has expired. Please sign in again.");
      }
    } catch {
      toast.error("Couldn't add the pass to Apple Wallet. Please try again.");
    }
  };

  return (
    <div className={cn("flex flex-col items-center pt-6 pb-10 md:pt-[72px]", className)}>
      {/* Site sign: a solid cream panel so the heading never blends into the
          sky behind it. The lanyard hangs from its bottom edge. */}
      <div className="relative w-full max-w-[420px] rounded-2xl border-b-4 border-[#6B0000] bg-[#fffdf8] px-6 pt-5 pb-4 text-center shadow-[0_14px_30px_-18px_rgba(42,23,21,0.45)]">
        {[
          "top-2.5 left-2.5",
          "top-2.5 right-2.5",
        ].map((pos) => (
          <span
            key={pos}
            aria-hidden
            className={`absolute ${pos} size-2 rounded-full bg-[#c9cfd4] shadow-[inset_0_-1px_1px_rgba(0,0,0,0.3)]`}
          />
        ))}
        <p className="font-sage mb-1 text-[12px] tracking-[0.14em] text-[#6B0000]/70 uppercase">
          Check-in pass
        </p>
        <h1 className="font-sage text-[32px] leading-[0.95] text-[#6B0000] uppercase md:text-[40px]">
          Your QR code
        </h1>
        <p className="mt-2 text-[15px] font-medium text-[#2A1715]/80">
          Show this at check-in, meals, and workshops.
        </p>
      </div>

      {user?.id ? (
        <LanyardBadge>
        <div className="w-full overflow-hidden rounded-[20px] bg-white">
          <div className="flex items-center justify-between bg-[#6B0000] px-5 pt-7 pb-3.5">
            <span className="font-sage text-lg text-[#FBF4E8] uppercase">
              {eventName}
            </span>
            <span className="text-[12px] font-bold tracking-[0.14em] text-[#F0A500] uppercase">
              Hacker
            </span>
          </div>
          <div className="flex justify-center px-6 pt-6 pb-5">
            <div data-hacker-keep-light className="rounded-2xl bg-white p-2">
              <HackerQR value={user.id} size={232} />
            </div>
          </div>
          <div className="relative border-t-2 border-dashed border-[#E6E1DA] py-4 pr-20 pl-6">
            {/* holographic "verified" sticker; hue follows the badge tilt */}
            <span
              aria-hidden
              className="absolute top-1/2 right-5 flex size-11 -translate-y-1/2 items-center justify-center rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_2px_4px_rgba(42,23,21,0.2)]"
              style={{
                backgroundImage:
                  "conic-gradient(from 0deg, #ffd38a, #ff9fd0, #a8d8ff, #b5ffcf, #fff1a0, #ffd38a)",
                filter: "hue-rotate(calc(var(--badge-tilt, 0) * 5deg)) saturate(1.2)",
              }}
            >
              <span className="font-sage text-[8px] leading-none tracking-wider text-[#6B0000]/80 uppercase">
                SH27
              </span>
            </span>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#8C8079] uppercase">
              Attendee
            </p>
            <p className="mt-0.5 truncate text-[15px] font-semibold text-[#2A1715]">
              {user.email}
            </p>
          </div>
        </div>
        </LanyardBadge>
      ) : (
        <p className="mt-8 text-sm text-[#2A1715]/55">Sign in to view your code.</p>
      )}

      {walletAvailableForUser === user?.id && (
        <a
          href={APPLE_WALLET_PASS_URL}
          onClick={handleAddToWallet}
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white transition-colors active:bg-black/80"
          aria-label="Add this hacker pass to Apple Wallet"
        >
          <WalletCards className="size-5" aria-hidden="true" />
          Add to Apple Wallet
        </a>
      )}
    </div>
  );
}
