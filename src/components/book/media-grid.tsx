import Image from "next/image";

import type { ResolvedMedia } from "@/lib/db/book-view";

/** Renders attached media by kind. Keeps the scaffold's viewer honest about the
 *  four media types without pulling in a full lightbox/player yet. */
export function MediaGrid({ media }: { media: ResolvedMedia[] }) {
  if (media.length === 0) return null;

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {media.map((m) => (
        <figure key={m.id} className="overflow-hidden rounded-xl bg-white/60">
          {m.url ? renderByKind(m) : <MissingMedia />}
          {m.caption && (
            <figcaption className="px-2 py-1 text-xs text-[var(--color-sepia)]">
              {m.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

function renderByKind(m: ResolvedMedia) {
  const url = m.url as string;
  switch (m.kind) {
    case "image":
      return (
        <div className="relative aspect-square">
          <Image src={url} alt={m.alt_text ?? ""} fill className="object-cover" sizes="33vw" />
        </div>
      );
    case "video":
      return <video src={url} controls className="aspect-square w-full object-cover" />;
    case "audio":
      return (
        <div className="flex aspect-square items-center justify-center p-3">
          <audio src={url} controls className="w-full" />
        </div>
      );
    case "document":
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex aspect-square items-center justify-center bg-[var(--color-parchment)] text-sm text-[var(--color-accent)]"
        >
          {m.file_name ?? "Open document"}
        </a>
      );
  }
}

function MissingMedia() {
  return (
    <div className="flex aspect-square items-center justify-center text-xs text-[var(--color-sepia-soft)]">
      unavailable
    </div>
  );
}
