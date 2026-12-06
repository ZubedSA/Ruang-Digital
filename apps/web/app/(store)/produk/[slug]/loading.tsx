export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-pulse">
      <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800 mb-6" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] w-full rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-full rounded bg-slate-200/80 dark:bg-slate-800/80" />
          <div className="h-24 w-full rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="h-12 w-full rounded-xl bg-emerald-200/70 dark:bg-emerald-900/40" />
          <div className="h-28 w-full rounded-2xl bg-slate-200/60 dark:bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}
