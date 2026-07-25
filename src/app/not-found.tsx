import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="font-serif text-4xl">Not found</h1>
      <p className="mt-3 text-[var(--color-sepia)]">
        This MemoryBook doesn&apos;t exist, or the link has expired.
      </p>
      <Link href="/" className="mt-6 text-[var(--color-accent)]">
        ← Return home
      </Link>
    </main>
  );
}
