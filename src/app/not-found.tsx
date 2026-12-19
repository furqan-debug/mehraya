import Link from "next/link";
import { MehrayaMonogram } from "@/components/shared/mehraya-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <MehrayaMonogram className="h-10 w-auto text-[#6c6052]" />
      <p className="luxury-eyebrow text-[#6c6052]">Error 404</p>
      <h1 className="font-serif text-3xl text-[#13100c]">Piece Not Found</h1>
      <p className="text-xs leading-relaxed text-[#6c6052]">
        The page or collection piece you requested could not be located.
      </p>
      <div className="flex gap-2.5 pt-2">
        <Button asChild size="sm">
          <Link href="/">Return Home</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/products">Explore Collections</Link>
        </Button>
      </div>
    </div>
  );
}
