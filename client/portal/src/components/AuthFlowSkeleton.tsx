import { Spinner } from "@/components/Spinner";
import { SkyBackdrop } from "@/pages/public/components/SkyBackdrop";

/**
 * Loading state for the public auth-flow pages (verify, callback, OAuth
 * callback): the login page's sky and city with a maroon spinner.
 */
export function AuthFlowSkeleton() {
  return (
    <main className="relative isolate min-h-svh overflow-hidden">
      <SkyBackdrop plain />
      <div
        role="status"
        aria-label="Signing you in"
        className="relative z-10 flex min-h-svh items-center justify-center"
      >
        <Spinner />
      </div>
    </main>
  );
}
