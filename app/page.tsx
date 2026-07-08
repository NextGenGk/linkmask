import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default function Home() {
  const { userId } = auth();
  if (userId) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="max-w-xl">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Link<span className="text-accentSoft">Mask</span>
        </h1>
        <p className="mt-4 text-lg text-neutral-400">
          Paste any long URL. Get back a short link under your own domain —
          the original source never shows in the address bar.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/sign-up"
            className="rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:bg-accentSoft"
          >
            Get started
          </Link>
          <Link
            href="/sign-in"
            className="rounded-lg border border-border px-6 py-3 font-medium text-neutral-300 transition hover:border-neutral-500"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
