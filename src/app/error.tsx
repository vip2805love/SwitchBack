"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/FeedbackStates";

// reset() just re-runs the failed segment - enough for a one-shot 503.
// The bookings list handles its own errors inline so its toolbar stays usable.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="rounded-2xl border border-line bg-card">
        <ErrorState
          title="Something went wrong"
          description="The booking service didn't respond as expected. Try again in a moment."
          onRetry={reset}
        />
      </div>
    </main>
  );
}
