"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Search, X } from "lucide-react";

const CURATED_TERMS = [
  "Aroma Candle",
  "Ceramic Vase",
  "Throw",
  "Sculpture",
  "Table Lamp",
];

export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    router.push(
      trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products"
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Search collection"
          className="inline-flex h-9 w-9 items-center justify-center text-[#13100c] transition-opacity hover:opacity-65 cursor-pointer"
        >
          <Search className="h-[18px] w-[18px] stroke-[1.5]" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#13100c]/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-x-0 top-0 z-50 border-b border-[#aba093] bg-[#e7e2db] px-6 py-10 shadow-xl">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-center justify-between">
              <Dialog.Title className="luxury-eyebrow text-[#6c6052]">
                Search Mehraya Collection
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close search"
                  className="p-1 text-[#6c6052] hover:text-[#13100c] cursor-pointer"
                >
                  <X className="h-5 w-5 stroke-[1.5]" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleSearch} className="mt-5 flex items-center border-b border-[#13100c] pb-2">
              <Search className="mr-3 h-5 w-5 shrink-0 stroke-[1.5] text-[#6c6052]" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search vessels, candles, sculptures, textiles..."
                className="w-full bg-transparent font-serif text-xl text-[#13100c] placeholder:text-[#6c6052]/70 focus:outline-none sm:text-2xl"
              />
              <button
                type="submit"
                className="ml-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#13100c] hover:text-[#3e3327] cursor-pointer"
              >
                Search <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#6c6052]">
                Popular:
              </span>
              {CURATED_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push(`/products?q=${encodeURIComponent(term)}`);
                  }}
                  className="rounded-[2px] border border-[#aba093] bg-[#f2efe9] px-3 py-1 text-[11px] text-[#3e3327] transition-colors hover:border-[#13100c] hover:bg-[#13100c] hover:text-[#e7e2db] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
