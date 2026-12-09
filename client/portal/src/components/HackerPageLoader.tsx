import { LoadingScreen } from "@/components/Spinner";

interface HackerPageLoaderProps {
  /** Paint the cream canvas too, for loaders outside `HackerLayout`. */
  fullscreen?: boolean;
}

/** Suspense / data fallback for hacker routes: a centered maroon spinner. */
export function HackerPageLoader({
  fullscreen = false,
}: HackerPageLoaderProps) {
  return <LoadingScreen fullscreen={fullscreen} />;
}
