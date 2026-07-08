import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-3xl font-bold text-white">Link not found</h1>
      <p className="text-neutral-400">
        This short link doesn&apos;t exist or has been deleted.
      </p>
      <Link href="/" className="mt-4 text-accentSoft hover:underline">
        Go home
      </Link>
    </main>
  );
}
