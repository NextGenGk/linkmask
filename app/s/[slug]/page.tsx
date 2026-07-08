import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import IframeMask from "./IframeMask";

export const dynamic = "force-dynamic";

export default async function ShortLinkPage({ params }: { params: { slug: string } }) {
  const link = await prisma.shortLink.findUnique({ where: { slug: params.slug } });

  if (!link) {
    notFound();
  }

  // Fire-and-forget click increment — don't block the render on this write.
  prisma.shortLink
    .update({ where: { id: link.id }, data: { clicks: { increment: 1 } } })
    .catch(() => {
      /* non-fatal: click tracking is best-effort */
    });

  if (link.framingBlocked) {
    // Known limitation: this reveals the real URL. The dashboard warns the
    // user about this at link-creation time.
    redirect(link.targetUrl);
  }

  return <IframeMask targetUrl={link.targetUrl} />;
}
