"use client";

import { useActionState } from "react";
import Link from "next/link";

import { createBook, type CreateBookResult } from "./actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea, Label } from "@/components/ui/input";

export default function CreateBookPage() {
  const [state, formAction, pending] = useActionState<CreateBookResult | null, FormData>(
    createBook,
    null,
  );

  if (state?.ok) {
    return <CreatedSuccess result={state} />;
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <Link href="/" className="text-sm text-[var(--color-accent)]">
        ← Back
      </Link>
      <h1 className="mt-4 font-serif text-3xl text-[var(--color-ink)]">
        Start a MemoryBook
      </h1>
      <p className="mt-2 text-sm text-[var(--color-sepia)]">
        Create a living record for someone you love. You&apos;ll get an edit code to
        share with family and a view code for everyone else.
      </p>

      <Card className="mt-8">
        <form action={formAction} className="space-y-5">
          <div>
            <Label htmlFor="fullName">Their name</Label>
            <Input id="fullName" name="fullName" placeholder="e.g. Grandpa Joe Alvarez" required />
          </div>

          <div>
            <Label htmlFor="ownerEmail">Your email</Label>
            <Input id="ownerEmail" name="ownerEmail" type="email" placeholder="you@example.com" required />
            <p className="mt-1 text-xs text-[var(--color-sepia-soft)]">
              Used only for recovery and notifications. Never shown publicly.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="birthDate">Birth date</Label>
              <Input id="birthDate" name="birthDate" type="date" />
            </div>
            <div>
              <Label htmlFor="deathDate">Death date (optional)</Label>
              <Input id="deathDate" name="deathDate" type="date" />
            </div>
          </div>

          <div>
            <Label htmlFor="shortBio">A short line about them</Label>
            <Textarea id="shortBio" name="shortBio" rows={2} placeholder="Baker, veteran, grandfather of nine." />
          </div>

          {state && !state.ok && (
            <p className="text-sm text-red-700">{state.error}</p>
          )}

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Creating…" : "Create MemoryBook"}
          </Button>
        </form>
      </Card>
    </main>
  );
}

function CreatedSuccess({
  result,
}: {
  result: Extract<CreateBookResult, { ok: true }>;
}) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-serif text-3xl">Your MemoryBook is ready</h1>
      <p className="mt-2 text-sm text-[var(--color-sepia)]">
        Save these codes now — for security we can&apos;t show them again.
      </p>

      <Card className="mt-8 space-y-4">
        <CodeRow label="Edit code (family who can add stories)" code={result.editCode} />
        <CodeRow label="View code (everyone else)" code={result.viewCode} />
        <div>
          <p className="text-sm font-medium">Shareable view link</p>
          <p className="mt-1 break-all rounded-lg bg-[var(--color-parchment)] px-3 py-2 font-mono text-xs">
            {result.shareUrl}
          </p>
        </div>
      </Card>

      <div className="mt-6 flex gap-3">
        <Link href={`/book/${result.bookId}/edit`}>
          <Button>Start adding stories</Button>
        </Link>
        <Link href={`/book/${result.bookId}`}>
          <Button variant="secondary">Preview</Button>
        </Link>
      </div>
    </main>
  );
}

function CodeRow({ label, code }: { label: string; code: string }) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <p className="mt-1 rounded-lg bg-[var(--color-parchment)] px-3 py-2 font-mono text-lg tracking-widest">
        {code}
      </p>
    </div>
  );
}
