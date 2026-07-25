import type { TimelineEventView } from "@/lib/db/book-view";
import { MediaGrid } from "@/components/book/media-grid";
import { formatEventDate } from "@/lib/utils";

export function Timeline({ events }: { events: TimelineEventView[] }) {
  if (events.length === 0) return null;

  return (
    <div className="relative border-l border-[var(--color-sepia-soft)]/60 pl-6">
      {events.map((event) => (
        <article key={event.id} className="relative pb-10">
          <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[var(--color-parchment)] bg-[var(--color-accent)]" />
          <p className="text-xs uppercase tracking-wide text-[var(--color-sepia)]">
            {formatEventDate(event.event_date, event.precision)}
            {event.event_end_date &&
              ` – ${formatEventDate(event.event_end_date, event.precision)}`}
          </p>
          <h3 className="mt-1 font-serif text-lg text-[var(--color-ink)]">{event.title}</h3>
          {event.description && (
            <p className="mt-1 text-sm text-[var(--color-sepia)]">{event.description}</p>
          )}
          <MediaGrid media={event.media} />
        </article>
      ))}
    </div>
  );
}
