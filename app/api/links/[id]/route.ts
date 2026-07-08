import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const link = await prisma.shortLink.findUnique({ where: { id: params.id } });

  if (!link) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  if (link.userId !== userId) {
    // Don't reveal existence of another user's link — same message as not-found.
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  await prisma.shortLink.delete({ where: { id: params.id } });

  return NextResponse.json({ success: true });
}
