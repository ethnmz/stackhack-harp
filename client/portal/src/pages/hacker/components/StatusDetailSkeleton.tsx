import { LoadingScreen } from "@/components/Spinner";

interface StatusDetailSkeletonProps {
  /** What is loading, e.g. "Application". */
  label: string;
}

/** Loading state shared by the application, RSVP, and travel RSVP pages. */
export function StatusDetailSkeleton({ label }: StatusDetailSkeletonProps) {
  return <LoadingScreen label={`Loading ${label}`} />;
}
