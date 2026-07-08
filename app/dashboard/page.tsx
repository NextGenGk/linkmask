import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId } = auth();
  if (!userId) return null; // middleware already guarantees this won't happen

  const links = await prisma.shortLink.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const serialized = links.map((l) => ({
    id: l.id,
    slug: l.slug,
    targetUrl: l.targetUrl,
    framingBlocked: l.framingBlocked,
    clicks: l.clicks,
    createdAt: l.createdAt.toISOString(),
    shortUrl: `${appUrl}/s/${l.slug}`,
  }));

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Link<span className="text-accentSoft">Mask</span>
        </h1>
        <div className="[&_.cl-userButtonBox]:h-8 [&_.cl-userButtonBox]:w-8">
          <UserButton afterSignOutUrl="/" />
        </div>
      </header>

      <DashboardClient initialLinks={serialized} />
    </main>
  );
}
