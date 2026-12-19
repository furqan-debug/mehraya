"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <p className="luxury-eyebrow text-[#6c6052]">Maison Mehraya</p>
      <h1 className="font-serif text-2xl text-[#13100c]">
        Something went wrong
      </h1>
      <p className="text-xs text-[#6c6052]">
        {error.message ||
          "An unexpected error occurred while loading this page."}
      </p>
      <Button onClick={reset} variant="outline" size="sm">
        Try Again
      </Button>
    </div>
  );
}
