import { WalletCards } from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import Session from "supertokens-auth-react/recipe/session";

import { cn } from "@/shared/lib/utils";
import { useUserStore } from "@/shared/stores";

import { HackerQR } from "../../components/HackerQR";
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
    <div className={cn("flex flex-col items-center pt-6 md:pt-10", className)}>
      <div className="mb-6 text-center">
        <p className="font-sage mb-1.5 text-[12px] tracking-[0.1em] text-[#8C8079] uppercase">
          Check-in pass
        </p>
        <h1 className="font-sage text-[32px] leading-[0.95] text-[#6B0000] uppercase md:text-[40px]">
          Your QR code
        </h1>
        <p className="mt-2 text-[15px] text-[#2A1715]/65">
          Show this at check-in, meals, and workshops.
        </p>
      </div>

      {user?.id ? (
        <div className="w-full max-w-[340px] overflow-hidden rounded-3xl border border-[#E6E1DA] bg-white shadow-[0_24px_48px_-28px_rgba(42,23,21,0.35)]">
          <div className="flex items-center justify-between bg-[#6B0000] px-5 py-3.5">
            <span className="font-sage text-lg text-[#FBF4E8] uppercase">
              {eventName}
            </span>
            <span className="rounded-full bg-[#F0A500] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#2A1715] uppercase">
              Hacker
            </span>
          </div>
          <div className="flex justify-center px-6 pt-6 pb-5">
            <div data-hacker-keep-light className="rounded-2xl bg-white p-2">
              <HackerQR value={user.id} size={232} />
            </div>
          </div>
          <div className="relative border-t-2 border-dashed border-[#E6E1DA] px-6 py-4">
            <span className="absolute -top-3 -left-3 size-6 rounded-full bg-[#F4F1EC]" />
            <span className="absolute -top-3 -right-3 size-6 rounded-full bg-[#F4F1EC]" />
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#8C8079] uppercase">
              Attendee
            </p>
            <p className="mt-0.5 truncate text-[15px] font-semibold text-[#2A1715]">
              {user.email}
            </p>
          </div>
        </div>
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
