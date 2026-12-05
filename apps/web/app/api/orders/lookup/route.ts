import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { normalizeWhatsAppNumber } from '@/lib/notifications';

export async function POST(req: NextRequest) {
  try {
    const { orderNumber, contact } = await req.json();

    if (!orderNumber?.trim() || !contact?.trim()) {
      return NextResponse.json(
        { error: 'Nomor pesanan dan email atau nomor WhatsApp wajib diisi.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: {
          equals: orderNumber.trim(),
          mode: 'insensitive',
        },
      },
      include: {
        user: {
          select: { email: true, phone: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Pesanan tidak ditemukan. Periksa kembali nomor pesanan Anda.' },
        { status: 404 }
      );
    }

    const inputContact = contact.trim().toLowerCase();
    const orderEmail = (order.customerEmail || order.user?.email || '').trim().toLowerCase();
    const normalizedInputPhone = normalizeWhatsAppNumber(contact);
    const normalizedOrderPhone = normalizeWhatsAppNumber(order.customerPhone || order.user?.phone);

    const emailMatches = orderEmail !== '' && inputContact === orderEmail;
    const phoneMatches =
      normalizedInputPhone !== null &&
      normalizedOrderPhone !== null &&
      normalizedInputPhone === normalizedOrderPhone;

    if (!emailMatches && !phoneMatches) {
      return NextResponse.json(
        { error: 'Email atau nomor WhatsApp tidak cocok dengan data pesanan.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      accessToken: order.accessToken,
    });
  } catch (error: any) {
    console.error('Order lookup error:', error);
    return NextResponse.json(
      { error: 'Gagal mencari pesanan. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}
