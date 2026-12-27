import Link from 'next/link';
import type { CalendarEvent } from '@/lib/filters';

const labels = { start: 'Applications open', last: 'Application deadline', exam: 'Exam date', result: 'Result date' };

export function HeroUpcoming({ events }: { events: CalendarEvent[] }) {
  return <section aria-labelledby="hero-upcoming" className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10">
    <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-6">
      <div><h2 id="hero-upcoming" className="text-lg font-bold text-white">Upcoming</h2><p className="mt-1 text-xs text-navy-200">Application dates, exams and results to keep track of.</p></div>
      <Link href="/events" className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-saffron-300 hover:underline">View all →</Link>
    </div>
    {events.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{events.slice(0, 4).map(event => <li key={`${event.post.id}-${event.kind}-${event.iso}`}>
      <Link href={`/${event.post.category}/${event.post.slug}`} className="flex h-full gap-3 rounded-xl border border-white/15 bg-white/5 p-4 transition hover:border-saffron-300/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-saffron-300">
        <time dateTime={event.iso} className="shrink-0 text-center text-white"><span className="block text-2xl font-bold">{event.iso.slice(8, 10)}</span><span className="text-xs text-saffron-300">{new Date(`${event.iso}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</span></time>
        <div className="min-w-0"><p className="text-xs font-semibold text-saffron-300">{labels[event.kind]}</p><p className="mt-1 line-clamp-3 text-sm font-medium leading-5 text-white">{event.post.titleEn}</p></div>
      </Link>
    </li>)}</ul> : <p className="mt-4 rounded-xl border border-white/15 p-4 text-sm text-navy-200">No upcoming dates have been announced in published posts yet.</p>}
  </section>;
}
