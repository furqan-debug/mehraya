import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-xs text-muted-foreground">
        The page or product you requested could not be found.
      </p>
      <div className="flex gap-2 pt-2">
        <Button asChild size="sm">
          <Link href="/">Return Home</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/products">Browse Products</Link>
        </Button>
      </div>
    </div>
  );
}
