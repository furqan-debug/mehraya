export default function GlobalLoading() {
  return (
    <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-10 space-y-8 animate-pulse">
      <div className="h-8 w-64 bg-[#ddd6cc]" />
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[4/5] border border-[#c5bcb0] bg-[#dfd9cf]" />
            <div className="h-4 w-3/4 bg-[#ddd6cc]" />
            <div className="h-3 w-1/3 bg-[#ddd6cc]" />
          </div>
        ))}
      </div>
    </div>
  );
}
