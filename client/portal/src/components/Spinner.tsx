import { SkyBackdrop } from "@/pages/public/components/SkyBackdrop";
import { cn } from "@/shared/lib/utils";

/** Maroon ring spinner used for every loading state in the portal. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-9 animate-spin rounded-full border-[3px] border-[#6B0000]/15 border-t-[#6B0000]",
        className,
      )}
    />
  );
}

interface LoadingScreenProps {
  /** Cover the whole viewport with the sky-and-city backdrop. */
  fullscreen?: boolean;
  label?: string;
  className?: string;
}

/** Centered spinner that fills its area (or the whole screen). */
export function LoadingScreen({
  fullscreen = false,
  label = "Loading",
  className,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "flex w-full items-center justify-center",
        fullscreen ? "relative isolate min-h-svh" : "min-h-[50vh] flex-1",
        className,
      )}
    >
      {/* Full-screen loads sit on the login page's sky and city. */}
      {fullscreen && <SkyBackdrop fixed plain />}
      <Spinner />
    </div>
  );
}
