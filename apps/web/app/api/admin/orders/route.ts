import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { neonQuery } from '@/lib/neon';
import { paymentService } from '@/lib/payment';
import { getAdminSession } from '@/lib/auth';
import { OrderStatus } from '@ruang-digital/types';

const PAID_STATUSES: OrderStatus[] = ['PAID', 'COMPLETED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized: Akses khusus admin.' }, { status: 401 });
    }
    const { orderId, status, courier, trackingNumber } = await req.json();

    if (!orderId || !status) {
      return NextResponse.json({ error: 'orderId dan status wajib diisi.' }, { status: 400 });
    }

    let updatedOrder: any = null;
    let fulfillmentInfo: { emailSent?: boolean; whatsappSent?: boolean; buyerWhatsAppUrl?: string | null } = {};

    if (PAID_STATUSES.includes(status as OrderStatus)) {
      const result = await paymentService.confirmManualPayment(orderId, status as OrderStatus);
      const orderWithDetails = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true, licenses: true },
      });

      const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
      const proto = req.headers.get('x-forwarded-proto') || 'https';
      const originOverride = host ? `${proto}://${host}` : undefined;

      const { buildBuyerWhatsAppDeliveryUrl } = await import('@/lib/notifications');
      const buyerWhatsAppUrl = orderWithDetails
        ? buildBuyerWhatsAppDeliveryUrl(
            {
              orderNumber: orderWithDetails.orderNumber,
              accessToken: orderWithDetails.accessToken || '',
              customerName: orderWithDetails.customerName || 'Pelanggan',
              customerEmail: orderWithDetails.customerEmail || '',
              customerPhone: orderWithDetails.customerPhone,
              totalAmount: orderWithDetails.totalAmount,
              items: orderWithDetails.items.map((it) => ({
                productName: it.productName,
                productType: it.productType,
                quantity: it.quantity,
                price: it.price,
              })),
              licenses: orderWithDetails.licenses.map((l) => ({
                productName:
                  orderWithDetails.items.find((it) => it.productId === l.productId)?.productName || 'Produk Digital',
                licenseKey: l.licenseKey,
              })),
              hasDigital: orderWithDetails.items.some((it) => it.productType === 'DIGITAL'),
              hasPhysical: orderWithDetails.items.some((it) => it.productType === 'PHYSICAL'),
            },
            originOverride
          )
        : null;

      fulfillmentInfo = {
        emailSent: result.emailSent,
        whatsappSent: result.whatsappSent,
        buyerWhatsAppUrl,
      };
      updatedOrder = orderWithDetails || { id: orderId, status: result.orderStatus };
    } else {
      const orderRows = await neonQuery<any>(
        `UPDATE "Order" SET status = $1, "updatedAt" = NOW() WHERE id = $2 RETURNING *`,
        [status, orderId]
      );

      if (!orderRows || orderRows.length === 0) {
        return NextResponse.json({ error: 'Order tidak ditemukan.' }, { status: 404 });
      }
      updatedOrder = orderRows[0];
    }

    // Update shipment if provided
    if (trackingNumber || courier) {
      const shipmentRows = await neonQuery<any>(
        'SELECT id, courier, "trackingNumber", status FROM "Shipment" WHERE "orderId" = $1 LIMIT 1',
        [orderId]
      );

      if (shipmentRows && shipmentRows.length > 0) {
        const shp = shipmentRows[0];
        const newCourier = courier || shp.courier;
        const newTracking = trackingNumber || shp.trackingNumber;
        const newShipmentStatus = status === 'SHIPPED' ? 'SHIPPED' : status === 'DELIVERED' ? 'DELIVERED' : shp.status;
        const isShipped = status === 'SHIPPED';

        await neonQuery(
          `UPDATE "Shipment" SET 
            courier = $1,
            "trackingNumber" = $2,
            status = $3,
            "shippedAt" = CASE WHEN $4::boolean THEN NOW() ELSE "shippedAt" END,
            "updatedAt" = NOW()
          WHERE id = $5`,
          [newCourier, newTracking, newShipmentStatus, isShipped, shp.id]
        );
      }
    }

    // Create Audit Log
    const auditId = `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    await neonQuery(
      `INSERT INTO "AuditLog" (id, action, entity, "entityId", details, "createdAt")
       VALUES ($1, 'UPDATE_ORDER_STATUS', 'Order', $2, $3, NOW())`,
      [auditId, orderId, JSON.stringify({ status, trackingNumber })]
    );

    return NextResponse.json({ success: true, order: updatedOrder, ...fulfillmentInfo });
  } catch (error: any) {
    console.error('Order status update error:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memperbarui status order.' },
      { status: 500 }
    );
  }
}

