import Image from "next/image";

import type { MemoryBook } from "@/lib/db/database.types";
import { formatLifespan } from "@/lib/utils";

export function BookHeader({
  book,
  profileUrl,
  coverUrl,
}: {
  book: MemoryBook;
  profileUrl: string | null;
  coverUrl: string | null;
}) {
  const lifespan = formatLifespan(book.birth_date, book.death_date);

  return (
    <header className="relative">
      <div className="relative h-56 w-full overflow-hidden rounded-b-3xl bg-[var(--color-sepia-soft)]/30 sm:h-72">
        {coverUrl && (
          <Image src={coverUrl} alt="" fill priority className="object-cover" sizes="100vw" />
        )}
      </div>

      <div className="mx-auto -mt-16 max-w-3xl px-6">
        <div className="flex items-end gap-5">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-[var(--color-parchment)] bg-[var(--color-sepia-soft)]/40 shadow-md">
            {profileUrl && (
              <Image src={profileUrl} alt={book.full_name} fill className="object-cover" sizes="112px" />
            )}
          </div>
          <div className="pb-2">
            <h1 className="font-serif text-3xl text-[var(--color-ink)]">{book.full_name}</h1>
            {lifespan && <p className="text-sm text-[var(--color-sepia)]">{lifespan}</p>}
          </div>
        </div>
        {book.short_bio && (
          <p className="mt-4 max-w-2xl text-[var(--color-sepia)]">{book.short_bio}</p>
        )}
      </div>
    </header>
  );
}
