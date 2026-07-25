"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import type { MemoryBook, Section, TimelineEvent } from "@/lib/db/database.types";
import {
  updateBook,
  addSection,
  addTimelineEvent,
  type ActionResult,
} from "@/app/book/[bookId]/edit/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea, Label } from "@/components/ui/input";
import { formatEventDate } from "@/lib/utils";

export function BookEditor({
  book,
  sections,
  timeline,
}: {
  book: MemoryBook;
  sections: Section[];
  timeline: TimelineEvent[];
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl">Edit MemoryBook</h1>
        <Link href={`/book/${book.id}`}>
          <Button variant="secondary">View</Button>
        </Link>
      </div>

      <EditorForm
        title="Details"
        action={(fd) => updateBook(book.id, fd)}
        submitLabel="Save details"
      >
        <Field label="Name" name="fullName" defaultValue={book.full_name} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Birth date" name="birthDate" type="date" defaultValue={book.birth_date ?? ""} />
          <Field label="Death date" name="deathDate" type="date" defaultValue={book.death_date ?? ""} />
        </div>
        <div>
          <Label htmlFor="shortBio">Short bio</Label>
          <Textarea id="shortBio" name="shortBio" rows={2} defaultValue={book.short_bio ?? ""} />
        </div>
        <div>
          <Label htmlFor="longBio">Life story</Label>
          <Textarea id="longBio" name="longBio" rows={6} defaultValue={book.long_bio ?? ""} />
        </div>
      </EditorForm>

      <section className="mt-12">
        <h2 className="font-serif text-2xl">Story sections</h2>
        <ul className="mt-3 space-y-1 text-sm text-[var(--color-sepia)]">
          {sections.map((s) => (
            <li key={s.id}>• {s.title}</li>
          ))}
          {sections.length === 0 && <li className="text-[var(--color-sepia-soft)]">None yet.</li>}
        </ul>
        <EditorForm
          title="Add a section"
          action={(fd) => addSection(book.id, fd)}
          submitLabel="Add section"
          resetOnSuccess
        >
          <Field label="Title" name="title" placeholder="Childhood" />
        </EditorForm>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl">Timeline</h2>
        <ul className="mt-3 space-y-1 text-sm text-[var(--color-sepia)]">
          {timeline.map((e) => (
            <li key={e.id}>
              • {formatEventDate(e.event_date, e.precision) || "—"} · {e.title}
            </li>
          ))}
          {timeline.length === 0 && <li className="text-[var(--color-sepia-soft)]">None yet.</li>}
        </ul>
        <EditorForm
          title="Add an event"
          action={(fd) => addTimelineEvent(book.id, fd)}
          submitLabel="Add event"
          resetOnSuccess
        >
          <Field label="Title" name="title" placeholder="Married in Chicago" />
          <Field label="Date" name="eventDate" type="date" />
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={2} />
          </div>
        </EditorForm>
      </section>
    </main>
  );
}

function EditorForm({
  title,
  action,
  submitLabel,
  resetOnSuccess,
  children,
}: {
  title: string;
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel: string;
  resetOnSuccess?: boolean;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <Card className="mt-6">
      <h3 className="font-serif text-lg">{title}</h3>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fd = new FormData(form);
          startTransition(async () => {
            const result = await action(fd);
            setMessage(
              result.ok
                ? { ok: true, text: "Saved." }
                : { ok: false, text: result.error },
            );
            if (result.ok && resetOnSuccess) form.reset();
          });
        }}
      >
        {children}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
          {message && (
            <span className={message.ok ? "text-sm text-green-700" : "text-sm text-red-700"}>
              {message.text}
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} />
    </div>
  );
}
