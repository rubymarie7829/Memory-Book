"use client";

import { useActionState } from "react";

import { redeemCode, type RedeemResult } from "@/app/access/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

/**
 * Shown when a visitor lacks access to a book. On success the page reloads so
 * the (now-granted) session renders the real content.
 */
export function CodeGate({ bookId, bookName }: { bookId: string; bookName: string }) {
  const [state, formAction, pending] = useActionState<RedeemResult | null, FormData>(
    async (prev, formData) => {
      const result = await redeemCode(prev, formData);
      if (result.ok && typeof window !== "undefined") {
        window.location.reload();
      }
      return result;
    },
    null,
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <Card>
        <h1 className="font-serif text-2xl">{bookName}</h1>
        <p className="mt-2 text-sm text-[var(--color-sepia)]">
          This MemoryBook is private. Enter the code a family member shared with you.
        </p>
        <form action={formAction} className="mt-6 space-y-4">
          <input type="hidden" name="bookId" value={bookId} />
          <div>
            <Label htmlFor="code">Access code</Label>
            <Input
              id="code"
              name="code"
              autoComplete="off"
              placeholder="XXXX-XXXX-XXXX"
              className="font-mono tracking-widest"
              required
            />
          </div>
          {state && !state.ok && <p className="text-sm text-red-700">{state.error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Checking…" : "Open MemoryBook"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
