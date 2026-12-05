import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ error: 'Product ID diperlukan' }, { status: 400 });
    }

    const reviews = await prisma.review.findMany({
      where: { productId, isApproved: true },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1))
        : 5.0;

    return NextResponse.json({
      success: true,
      data: reviews,
      totalReviews: reviews.length,
      averageRating,
    });
  } catch (error: any) {
    console.error('Reviews GET error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId, rating, comment, orderNumber, customerEmail } = body;

    if (!productId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating (1-5) dan Produk wajib diisi' }, { status: 400 });
    }

    if (!orderNumber?.trim() || !customerEmail?.trim()) {
      return NextResponse.json(
        { error: 'Nomor pesanan dan email pembelian wajib diisi untuk verifikasi ulasan' },
        { status: 400 }
      );
    }

    // Check if guest order has purchased & paid for this product
    const eligibleOrderItem = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          orderNumber: { equals: orderNumber.trim(), mode: 'insensitive' },
          customerEmail: { equals: customerEmail.trim(), mode: 'insensitive' },
          status: { in: ['PAID', 'COMPLETED', 'SHIPPED', 'DELIVERED'] },
        },
      },
      include: {
        order: {
          select: { customerName: true, userId: true },
        },
      },
    });

    if (!eligibleOrderItem) {
      return NextResponse.json(
        { error: 'Pesanan berbayar untuk produk ini dengan nomor pesanan & email tersebut tidak ditemukan.' },
        { status: 403 }
      );
    }

    const reviewerName = eligibleOrderItem.order.customerName || 'Pembeli Terverifikasi';

    // Check if already reviewed for this orderItem
    const existingReview = await prisma.review.findFirst({
      where: {
        orderItemId: eligibleOrderItem.id,
        productId,
      },
    });

    if (existingReview) {
      const updated = await prisma.review.update({
        where: { id: existingReview.id },
        data: {
          rating: Number(rating),
          comment: comment?.trim() || null,
          reviewerName,
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: 'Ulasan Anda berhasil diperbarui!',
      });
    }

    const newReview = await prisma.review.create({
      data: {
        userId: eligibleOrderItem.order.userId || null,
        reviewerName,
        productId,
        orderItemId: eligibleOrderItem.id,
        rating: Number(rating),
        comment: comment?.trim() || null,
        isApproved: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: newReview,
      message: 'Terima kasih atas ulasan Anda!',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Review submission error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
