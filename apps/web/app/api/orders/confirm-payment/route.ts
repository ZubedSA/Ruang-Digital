import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  buildAdminWhatsAppConfirmUrl,
  sendAdminPaymentConfirmationAlert,
} from '@/lib/notifications';

export async function POST(req: NextRequest) {
  try {
    const { orderNumber, accessToken, paymentMethod } = await req.json();

    if (!orderNumber?.trim()) {
      return NextResponse.json({ error: 'Nomor pesanan wajib diisi.' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: orderNumber.trim() },
      include: {
        items: true,
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (order.accessToken && accessToken !== order.accessToken) {
      return NextResponse.json({ error: 'Token akses pesanan tidak valid.' }, { status: 403 });
    }

    const selectedMethod = paymentMethod === 'QRIS' ? 'QRIS' : 'DANA';

    // Update payment method choice in database
    if (order.payments[0]) {
      await prisma.payment.update({
        where: { id: order.payments[0].id },
        data: {
          provider: 'MANUAL',
          paymentMethod: selectedMethod,
        },
      });
    } else {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'MANUAL',
          paymentMethod: selectedMethod,
          status: 'PENDING',
          amount: order.totalAmount,
        },
      });
    }

    const alertPayload = {
      orderNumber: order.orderNumber,
      customerName: order.customerName || 'Pelanggan',
      customerEmail: order.customerEmail || '-',
      customerPhone: order.customerPhone,
      totalAmount: order.totalAmount,
      paymentMethod: selectedMethod,
      items: order.items.map((it) => ({
        productName: it.productName,
        quantity: it.quantity,
      })),
    };

    const whatsappAlertSent = await sendAdminPaymentConfirmationAlert(alertPayload);
    const whatsappUrl = buildAdminWhatsAppConfirmUrl(alertPayload);

    return NextResponse.json({
      success: true,
      whatsappAlertSent,
      whatsappUrl,
    });
  } catch (error: any) {
    console.error('Confirm payment error:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memproses konfirmasi pembayaran.' },
      { status: 500 }
    );
  }
}
