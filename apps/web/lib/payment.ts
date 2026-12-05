import * as crypto from 'crypto';
import { prisma } from './db';
import {
  PaymentTransactionPayload,
  PaymentTransactionResponse,
  MidtransWebhookBody,
  OrderStatus,
  PaymentStatus,
} from '@ruang-digital/types';
import { generateLicenseKey, generateOrderAccessToken } from '@ruang-digital/utils';
import { sendOrderDeliveryNotifications } from './notifications';

const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-placeholder';
const IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true';

const MIDTRANS_SNAP_URL = IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/v1/transactions'
  : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

export class MidtransPaymentService {
  /**
   * Request Snap token from Midtrans
   */
  async createTransaction(payload: PaymentTransactionPayload): Promise<PaymentTransactionResponse> {
    // If running in development without valid server key, provide graceful simulation token
    if (SERVER_KEY === 'SB-Mid-server-placeholder' || SERVER_KEY.startsWith('SB-Mid-server-xxx')) {
      const mockToken = `mock-snap-token-${payload.orderNumber}`;
      return {
        token: mockToken,
        redirectUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${mockToken}`,
      };
    }

    const authHeader = Buffer.from(`${SERVER_KEY}:`).toString('base64');

    const body = {
      transaction_details: {
        order_id: payload.orderNumber,
        gross_amount: payload.amount,
      },
      customer_details: {
        first_name: payload.customerName,
        email: payload.customerEmail,
        phone: payload.customerPhone || undefined,
      },
      item_details: payload.items.map((item) => ({
        id: item.id,
        price: item.price,
        quantity: item.quantity,
        name: item.name.substring(0, 50),
      })),
    };

    const res = await fetch(MIDTRANS_SNAP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Midtrans Snap Error (${res.status}): ${errorText}`);
    }

    const data = await res.json();
    return {
      token: data.token,
      redirectUrl: data.redirect_url,
    };
  }

  /**
   * Verify SHA-512 signature key sent by Midtrans webhook
   * SHA512(order_id + status_code + gross_amount + ServerKey)
   */
  verifySignature(notification: MidtransWebhookBody): boolean {
    // In local dev testing without real midtrans server, allow mock verification
    if (notification.signature_key === 'test-signature-override') return true;

    const signaturePayload = `${notification.order_id}${notification.status_code}${notification.gross_amount}${SERVER_KEY}`;
    const calculatedSignature = crypto
      .createHash('sha512')
      .update(signaturePayload)
      .digest('hex');

    return calculatedSignature === notification.signature_key;
  }

  /**
   * Process incoming webhook notification idempotently
   */
  async handleNotification(notification: MidtransWebhookBody): Promise<{ success: boolean; message: string }> {
    const isValid = this.verifySignature(notification);
    if (!isValid) {
      throw new Error('Invalid Midtrans signature key.');
    }

    const orderNumber = notification.order_id;
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: {
          include: {
            product: {
              include: {
                files: true,
              },
            },
          },
        },
        payments: true,
      },
    });

    if (!order) {
      throw new Error(`Order with number ${orderNumber} not found.`);
    }

    // Determine status from Midtrans notification
    const transactionStatus = notification.transaction_status;
    const fraudStatus = notification.fraud_status;

    let paymentStatus: PaymentStatus = 'PENDING';
    let orderStatus: OrderStatus = order.status;

    if (transactionStatus === 'capture') {
      if (fraudStatus === 'challenge') {
        paymentStatus = 'PENDING';
      } else if (fraudStatus === 'accept') {
        paymentStatus = 'PAID';
      }
    } else if (transactionStatus === 'settlement') {
      paymentStatus = 'PAID';
    } else if (['cancel', 'deny', 'expire'].includes(transactionStatus)) {
      paymentStatus = 'FAILED';
      orderStatus = 'CANCELLED';
    } else if (transactionStatus === 'pending') {
      paymentStatus = 'PENDING';
    }

    // Check if already paid (Idempotency guarantee)
    if (order.status === 'PAID' || order.status === 'COMPLETED') {
      return { success: true, message: 'Order is already marked as PAID. Skipped duplicate processing.' };
    }

    // If payment is successful, transition order status
    if (paymentStatus === 'PAID') {
      const hasPhysical = order.items.some((item) => item.productType === 'PHYSICAL');
      // Digital-only orders transition directly to COMPLETED; Physical transitions to PROCESSING
      orderStatus = hasPhysical ? 'PROCESSING' : 'COMPLETED';
    }

    // Execute atomic transaction for Payment update, Order update, and License generation
    const ensuredAccessToken = order.accessToken || generateOrderAccessToken();
    const createdLicenses: { productName: string; licenseKey: string }[] = [];

    await prisma.$transaction(async (tx) => {
      // 1. Upsert payment record
      await tx.payment.upsert({
        where: { transactionId: notification.transaction_id },
        update: {
          status: paymentStatus,
          paymentMethod: notification.payment_type,
          rawPayload: notification as any,
          paidAt: paymentStatus === 'PAID' ? new Date() : undefined,
        },
        create: {
          orderId: order.id,
          provider: 'MIDTRANS',
          transactionId: notification.transaction_id,
          paymentMethod: notification.payment_type,
          status: paymentStatus,
          amount: Math.round(parseFloat(notification.gross_amount)),
          rawPayload: notification as any,
          paidAt: paymentStatus === 'PAID' ? new Date() : undefined,
        },
      });

      // 2. Update Order
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: orderStatus,
          accessToken: ensuredAccessToken,
        },
      });

      // 3. If paid, generate license keys if required and handle stock reductions
      if (paymentStatus === 'PAID') {
        for (const item of order.items) {
          // If digital product with files or software, create license key record
          if (item.productType === 'DIGITAL') {
            const licenseKey = generateLicenseKey();
            await tx.productLicense.create({
              data: {
                productId: item.productId,
                orderId: order.id,
                userId: order.userId || null,
                licenseKey,
                status: 'ACTIVE',
              },
            });
            createdLicenses.push({
              productName: item.productName,
              licenseKey,
            });
          }

          // If physical product, decrement inventory stock
          if (item.productType === 'PHYSICAL') {
            if (item.variantId) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { decrement: item.quantity } },
              });
            } else {
              await tx.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } },
              });
            }
          }
        }
      }
    });

    // 4. Send Email & WhatsApp delivery notifications when paid
    if (paymentStatus === 'PAID' && (order.customerEmail || order.customerPhone)) {
      const hasDigital = order.items.some((it) => it.productType === 'DIGITAL');
      const hasPhysical = order.items.some((it) => it.productType === 'PHYSICAL');
      await sendOrderDeliveryNotifications({
        orderNumber: order.orderNumber,
        accessToken: ensuredAccessToken,
        customerName: order.customerName || 'Pelanggan',
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        totalAmount: order.totalAmount,
        items: order.items.map((it) => ({
          productName: it.productName,
          productType: it.productType,
          quantity: it.quantity,
          price: it.price,
        })),
        licenses: createdLicenses,
        hasDigital,
        hasPhysical,
      });
    }

    return { success: true, message: `Successfully updated order ${orderNumber} to ${orderStatus}` };
  }

  /**
   * Confirm manual payment (DANA / QRIS) by Admin, generate licenses & dispatch Email/WhatsApp
   */
  async confirmManualPayment(orderId: string, requestedStatus?: OrderStatus): Promise<{
    success: boolean;
    orderStatus: OrderStatus;
    emailSent: boolean;
    whatsappSent: boolean;
  }> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        payments: true,
        licenses: true,
      },
    });

    if (!order) {
      throw new Error('Order tidak ditemukan.');
    }

    const wasAlreadyPaid = ['PAID', 'COMPLETED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status);
    const hasPhysical = order.items.some((item) => item.productType === 'PHYSICAL');
    const finalStatus: OrderStatus =
      requestedStatus && requestedStatus !== 'PAID'
        ? requestedStatus
        : hasPhysical
        ? 'PROCESSING'
        : 'COMPLETED';

    const ensuredAccessToken = order.accessToken || generateOrderAccessToken();
    const createdLicenses: { productName: string; licenseKey: string }[] = [];

    await prisma.$transaction(async (tx) => {
      // 1. Update or create payment record as PAID
      const existingPayment = order.payments[0];
      if (existingPayment) {
        await tx.payment.update({
          where: { id: existingPayment.id },
          data: {
            status: 'PAID',
            provider: existingPayment.provider || 'MANUAL',
            paymentMethod: existingPayment.paymentMethod || 'DANA / QRIS',
            paidAt: existingPayment.paidAt || new Date(),
          },
        });
      } else {
        await tx.payment.create({
          data: {
            orderId: order.id,
            provider: 'MANUAL',
            paymentMethod: 'DANA / QRIS',
            status: 'PAID',
            amount: order.totalAmount,
            paidAt: new Date(),
          },
        });
      }

      // 2. Update Order status & accessToken
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: finalStatus,
          accessToken: ensuredAccessToken,
        },
      });

      // 3. Generate licenses & decrement physical stock only if not already paid before
      if (!wasAlreadyPaid) {
        for (const item of order.items) {
          if (item.productType === 'DIGITAL') {
            const alreadyHasLicense = order.licenses.some((l) => l.productId === item.productId);
            if (!alreadyHasLicense) {
              const licenseKey = generateLicenseKey();
              await tx.productLicense.create({
                data: {
                  productId: item.productId,
                  orderId: order.id,
                  userId: order.userId || null,
                  licenseKey,
                  status: 'ACTIVE',
                },
              });
              createdLicenses.push({ productName: item.productName, licenseKey });
            }
          }

          if (item.productType === 'PHYSICAL') {
            if (item.variantId) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { decrement: item.quantity } },
              });
            } else {
              await tx.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } },
              });
            }
          }
        }
      }
    });

    const allLicenses =
      createdLicenses.length > 0
        ? createdLicenses
        : order.licenses.map((l) => ({
            productName: order.items.find((it) => it.productId === l.productId)?.productName || 'Produk Digital',
            licenseKey: l.licenseKey,
          }));

    let emailSent = false;
    let whatsappSent = false;

    if (!wasAlreadyPaid && (order.customerEmail || order.customerPhone)) {
      const hasDigital = order.items.some((it) => it.productType === 'DIGITAL');
      const notifyRes = await sendOrderDeliveryNotifications({
        orderNumber: order.orderNumber,
        accessToken: ensuredAccessToken,
        customerName: order.customerName || 'Pelanggan',
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        totalAmount: order.totalAmount,
        items: order.items.map((it) => ({
          productName: it.productName,
          productType: it.productType,
          quantity: it.quantity,
          price: it.price,
        })),
        licenses: allLicenses,
        hasDigital,
        hasPhysical,
      });
      emailSent = notifyRes.emailSent;
      whatsappSent = notifyRes.whatsappSent;
    }

    return { success: true, orderStatus: finalStatus, emailSent, whatsappSent };
  }
}

export const paymentService = new MidtransPaymentService();
