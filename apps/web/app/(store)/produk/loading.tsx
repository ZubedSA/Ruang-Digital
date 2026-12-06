export default function CatalogLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-pulse space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-40 rounded-lg bg-slate-200/80 dark:bg-slate-800/80" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/70 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
          >
            <div className="aspect-[4/3] w-full bg-slate-200 dark:bg-slate-800" />
            <div className="p-3 sm:p-4 space-y-2.5">
              <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
