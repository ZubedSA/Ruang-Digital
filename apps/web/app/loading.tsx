export default function HomeLoading() {
  return (
    <div className="flex flex-col gap-10 sm:gap-16 animate-pulse">
      {/* Hero Skeleton */}
      <div className="border-b border-slate-200/60 bg-slate-50/70 dark:border-slate-800/60 dark:bg-slate-900/40 py-12 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 flex flex-col items-center space-y-5">
          <div className="h-6 w-48 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 sm:h-14 w-full max-w-xl rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-5/6 max-w-lg rounded-lg bg-slate-200/80 dark:bg-slate-800/80" />
          <div className="flex gap-3 pt-2 w-full max-w-sm justify-center">
            <div className="h-11 flex-1 rounded-xl bg-emerald-200/70 dark:bg-emerald-900/40" />
            <div className="h-11 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>

      {/* Product Grid Skeleton */}
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="h-7 w-44 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/70 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
            >
              <div className="aspect-[4/3] w-full bg-slate-200 dark:bg-slate-800" />
              <div className="p-3 sm:p-4 space-y-2.5">
                <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800 pt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
