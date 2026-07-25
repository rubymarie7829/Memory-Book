import type { SectionView } from "@/lib/db/book-view";
import { MediaGrid } from "@/components/book/media-grid";
import { renderRichText } from "@/components/book/rich-text";

export function SectionList({ sections }: { sections: SectionView[] }) {
  const visible = sections.filter((s) => s.is_visible);
  if (visible.length === 0) {
    return (
      <p className="text-sm text-[var(--color-sepia-soft)]">
        No stories yet. If you have the edit code, add the first chapter.
      </p>
    );
  }

  return (
    <div className="space-y-12">
      {visible.map((section) => (
        <section key={section.id} id={section.id}>
          <h2 className="font-serif text-2xl text-[var(--color-ink)]">{section.title}</h2>
          <div className="prose prose-sm mt-3 max-w-none text-[var(--color-ink)]">
            {renderRichText(section.content)}
          </div>
          <MediaGrid media={section.media} />
        </section>
      ))}
    </div>
  );
}
