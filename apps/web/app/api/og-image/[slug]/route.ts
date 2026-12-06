import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getStoreProductBySlug } from '@/lib/neon';

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    let product: any = null;
    try {
      product = await prisma.product.findUnique({
        where: { slug: params.slug },
        select: { featuredImage: true },
      });
    } catch {
      product = await getStoreProductBySlug(params.slug);
    }

    if (!product) {
      product = await getStoreProductBySlug(params.slug);
    }

    const imageSrc = product?.featuredImage || '';

    // If external HTTP(S) URL, redirect directly
    if (/^https?:\/\//i.test(imageSrc)) {
      return NextResponse.redirect(imageSrc, 302);
    }

    // If Base64 Data URL, decode to binary image so WhatsApp/Telegram crawlers can render it
    const dataUrlMatch = imageSrc.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
      const mimeType = dataUrlMatch[1];
      const base64Body = dataUrlMatch[2];
      const buffer = Buffer.from(base64Body, 'base64');

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }

    // Fallback to brand logo
    const fallbackUrl = new URL('/images/logo.png', req.url);
    return NextResponse.redirect(fallbackUrl, 302);
  } catch (error) {
    console.error('OG image route error:', error);
    const fallbackUrl = new URL('/images/logo.png', req.url);
    return NextResponse.redirect(fallbackUrl, 302);
  }
}
