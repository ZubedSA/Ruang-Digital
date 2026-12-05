import { NextRequest, NextResponse } from 'next/server';
import { createOrderFromCheckout } from '@/lib/cart';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();

    if (!payload.customerName?.trim() || !payload.customerEmail?.trim() || !payload.customerPhone?.trim()) {
      return NextResponse.json(
        { error: 'Nama lengkap, email, dan nomor WhatsApp wajib diisi untuk pengiriman produk.' },
        { status: 400 }
      );
    }

    const result = await createOrderFromCheckout(payload);

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memproses pesanan checkout.' },
      { status: 500 }
    );
  }
}
