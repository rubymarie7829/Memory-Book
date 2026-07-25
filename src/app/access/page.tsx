import Link from "next/link";

import { Card } from "@/components/ui/card";

/**
 * "I have a code" entry point. Access codes are per-book, so the natural entry
 * is the share link a relative sent (/b/<token>). This page explains that and
 * lets people paste a link.
 */
export default function AccessPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <Link href="/" className="text-sm text-[var(--color-accent)]">
        ← Back
      </Link>
      <h1 className="mt-4 font-serif text-3xl">Open a MemoryBook</h1>
      <Card className="mt-8">
        <p className="text-sm text-[var(--color-sepia)]">
          Someone in your family shared a link that looks like:
        </p>
        <p className="mt-2 rounded-lg bg-[var(--color-parchment)] px-3 py-2 font-mono text-xs">
          {`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/b/…`}
        </p>
        <p className="mt-4 text-sm text-[var(--color-sepia)]">
          Open that link to view the book. If you also have an <em>edit code</em>,
          you can enter it once the book opens to start adding stories.
        </p>
      </Card>
    </main>
  );
}
