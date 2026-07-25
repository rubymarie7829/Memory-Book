import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <p className="font-serif text-sm uppercase tracking-[0.2em] text-[var(--color-sepia)]">
        MemoryBook
      </p>
      <h1 className="mt-4 font-serif text-5xl leading-tight text-[var(--color-ink)]">
        Keep their story
        <br />
        for the ones who come next.
      </h1>
      <p className="mt-6 max-w-xl text-lg text-[var(--color-sepia)]">
        A living biography your whole family can build together — stories,
        photographs, recordings, and the moments that made a life. No accounts to
        set up. Just a code to share.
      </p>

      <div className="mt-10 flex gap-4">
        <Link href="/create">
          <Button className="px-6 py-3 text-base">Start a MemoryBook</Button>
        </Link>
        <Link href="/access">
          <Button variant="secondary" className="px-6 py-3 text-base">
            I have a code
          </Button>
        </Link>
      </div>

      <div className="mt-20 grid gap-4 sm:grid-cols-3">
        <Feature title="Stories" body="Chapters of a life — childhood, career, love, advice — in rich text with photos and audio." />
        <Feature title="Timeline" body="The milestones, in order. Births, moves, marriages, the day everything changed." />
        <Feature title="Shared, safely" body="An edit code for family, a view code for everyone else. Media is never public." />
      </div>
    </main>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <Card className="p-5">
      <h3 className="font-serif text-lg text-[var(--color-ink)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--color-sepia)]">{body}</p>
    </Card>
  );
}
