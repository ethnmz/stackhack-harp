import { useUserStore } from "@/shared/stores";

import { ApplicationWizard } from "./components/ApplicationWizard";

export default function ApplyPage() {
  const { user } = useUserStore();

  // Same cream sheet as the other hacker pages, so the form reads cleanly over
  // the warehouse backdrop. Extra bottom padding clears the fixed step bar.
  return (
    <div className="px-3 pt-4 pb-36 md:px-8 md:pt-[72px]">
      <div className="hacker-sheet mx-auto max-w-4xl py-2 md:py-4">
        <ApplicationWizard userEmail={user?.email} />
      </div>
    </div>
  );
}
