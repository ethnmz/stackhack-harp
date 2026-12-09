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
  /** Cover the whole viewport with the portal's cream background. */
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
        fullscreen ? "min-h-svh bg-[#FBF4E8]" : "min-h-[50vh] flex-1",
        className,
      )}
    >
      <Spinner />
    </div>
  );
}
