import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertSafeTargetUrl } from "@/lib/ssrf";
import { checkFramingBlocked } from "@/lib/frameCheck";
import { checkRateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs"; // needed for dns.lookup in ssrf.ts

const nanoid = customAlphabet("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 6);

const createLinkSchema = z.object({
  targetUrl: z.string().url({ message: "Please enter a valid URL." }),
});

async function generateUniqueSlug(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = nanoid();
    const existing = await prisma.shortLink.findUnique({ where: { slug } });
    if (!existing) return slug;
  }
  throw new Error("Could not generate a unique slug after 5 attempts.");
}

export async function GET() {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const links = await prisma.shortLink.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ links });
}

export async function POST(req: NextRequest) {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { success } = await checkRateLimit(userId);
  if (!success) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Max 20 links per hour." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  const { targetUrl } = parsed.data;

  const ssrfCheck = await assertSafeTargetUrl(targetUrl);
  if (!ssrfCheck.safe) {
    return NextResponse.json({ error: ssrfCheck.reason }, { status: 400 });
  }

  const framingBlocked = await checkFramingBlocked(targetUrl);
  const slug = await generateUniqueSlug();

  const link = await prisma.shortLink.create({
    data: {
      slug,
      targetUrl,
      framingBlocked,
      userId,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return NextResponse.json({
    id: link.id,
    slug: link.slug,
    shortUrl: `${appUrl}/s/${link.slug}`,
    framingBlocked: link.framingBlocked,
  });
}
