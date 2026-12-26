import type { ReactNode } from "react";

function LoadingFrame({ children, className = "max-w-6xl" }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={`mx-auto px-4 py-8 ${className}`}>
      <span className="sr-only">Loading content…</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function CardSkeleton() {
  return <div className="surface space-y-4 p-5"><div className="skeleton h-4 w-24" /><div className="skeleton h-6 w-5/6" /><div className="skeleton h-4 w-2/3" /><div className="skeleton h-9 w-28" /></div>;
}

export function ListingSkeleton() {
  return (
    <LoadingFrame>
      <div className="skeleton h-8 w-56" />
      <div className="skeleton mt-3 h-4 w-40" />
      <div className="surface my-6 grid gap-3 p-5 sm:grid-cols-3"><div className="skeleton h-12 sm:col-span-3" />{Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-11" />)}</div>
      <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}</div>
    </LoadingFrame>
  );
}

export function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading latest updates…</span>
      <div aria-hidden="true">
        <div className="bg-navy-900 px-4 py-10 sm:py-16">
          <div className="mx-auto grid max-w-7xl items-center gap-8 xl:grid-cols-2">
            <div className="space-y-5"><div className="skeleton h-12 w-5/6 !bg-navy-700" /><div className="skeleton h-12 w-2/3 !bg-navy-700" /><div className="skeleton h-5 w-4/5 !bg-navy-700" /><div className="skeleton h-14 w-full !bg-navy-700" /></div>
            <div className="grid grid-cols-2 gap-3">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-28 !bg-navy-700" />)}</div>
          </div>
        </div>
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-20" />)}</div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="surface space-y-6 p-5"><div className="skeleton h-7 w-1/2" />{Array.from({ length: 6 }, (_, j) => <div key={j} className="space-y-2"><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-2/3" /></div>)}</div>)}</div>
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <LoadingFrame className="max-w-3xl">
      <div className="skeleton h-4 w-40" />
      <div className="skeleton mt-6 h-6 w-24" />
      <div className="skeleton mt-4 h-9 w-full" />
      <div className="skeleton mt-2 h-9 w-2/3" />
      <div className="skeleton mt-4 h-4 w-1/2" />
      <div className="mt-5 flex gap-3"><div className="skeleton h-10 w-28" /><div className="skeleton h-10 w-28" /></div>
      {Array.from({ length: 3 }, (_, i) => <div key={i} className="surface mt-6 space-y-5 p-5"><div className="skeleton h-6 w-48" />{Array.from({ length: 4 }, (_, j) => <div key={j} className="skeleton h-5 w-full" />)}</div>)}
    </LoadingFrame>
  );
}
