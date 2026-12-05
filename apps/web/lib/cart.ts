import { prisma } from './db';
import { getAdminProductById } from './neon';
import { CartCalculation, CheckoutPayload, CheckoutResult, CartItemData } from '@ruang-digital/types';
import { generateOrderNumber, generateOrderAccessToken } from '@ruang-digital/utils';

const DEFAULT_SHIPPING_FLAT_FEE = 15000; // Rp 15.000 default flat shipping

/**
 * Recalculate cart totals strictly from the database (Zero Frontend Trust)
 */
export async function calculateCartTotals(
  rawItems: { productId: string; variantId?: string | null; quantity: number }[],
  couponCode?: string | null
): Promise<CartCalculation> {
  if (!rawItems || rawItems.length === 0) {
    return {
      items: [],
      subtotal: 0,
      discountAmount: 0,
      shippingFee: 0,
      total: 0,
      totalWeightInGrams: 0,
      hasPhysicalItems: false,
      couponCode: null,
    };
  }

  const items: CartItemData[] = [];
  let subtotal = 0;
  let totalWeight = 0;
  let hasPhysical = false;

  for (const raw of rawItems) {
    let product: any = null;
    try {
      product = await prisma.product.findUnique({
        where: { id: raw.productId },
        include: {
          variants: true,
        },
      });
    } catch {
      product = await getAdminProductById(raw.productId);
    }

    if (!product) {
      product = await getAdminProductById(raw.productId);
    }

    if (!product || product.status !== 'ACTIVE') continue;

    let price = product.discountPrice ?? product.basePrice;
    let stock = product.stock;
    let sku = product.sku;

    // Check variant override if selected
    if (raw.variantId) {
      const variant = product.variants?.find((v: any) => v.id === raw.variantId);
      if (variant) {
        price = variant.price;
        stock = variant.stock;
        sku = variant.sku;
      }
    }

    const qty = Math.max(1, Math.min(raw.quantity, stock > 0 ? stock : 999));
    const isPhysical = product.type === 'PHYSICAL';

    if (isPhysical) {
      hasPhysical = true;
      totalWeight += (product.weightInGrams || 200) * qty;
    }

    subtotal += price * qty;

    items.push({
      id: `${product.id}-${raw.variantId || 'base'}`,
      productId: product.id,
      variantId: raw.variantId,
      productName: product.name,
      productSlug: product.slug,
      productType: product.type,
      price,
      featuredImage: product.featuredImage,
      quantity: qty,
      stock,
      weightInGrams: product.weightInGrams ?? 0,
      sku,
    });
  }

  // Calculate Coupon Discount
  let discountAmount = 0;
  let verifiedCouponCode: string | null = null;

  if (couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: couponCode.trim().toUpperCase() },
    });

    const now = new Date();
    if (
      coupon &&
      coupon.isActive &&
      now >= coupon.startDate &&
      now <= coupon.endDate &&
      coupon.usedCount < coupon.quota &&
      subtotal >= coupon.minPurchase
    ) {
      verifiedCouponCode = coupon.code;
      if (coupon.discountType === 'PERCENTAGE') {
        const rawDiscount = (subtotal * coupon.discountValue) / 100;
        discountAmount = coupon.maxDiscount ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount;
      } else {
        discountAmount = Math.min(coupon.discountValue, subtotal);
      }
    }
  }

  const shippingFee = hasPhysical ? DEFAULT_SHIPPING_FLAT_FEE : 0;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  return {
    items,
    subtotal,
    discountAmount: Math.round(discountAmount),
    shippingFee,
    total: Math.round(total),
    totalWeightInGrams: totalWeight,
    hasPhysicalItems: hasPhysical,
    couponCode: verifiedCouponCode,
  };
}

/**
 * Atomically create order from checkout and request payment token
 */
export async function createOrderFromCheckout(
  payload: CheckoutPayload
): Promise<CheckoutResult> {
  const calculation = await calculateCartTotals(payload.items, payload.couponCode);

  if (calculation.items.length === 0) {
    throw new Error('Keranjang belanja kosong atau produk tidak valid.');
  }

  if (calculation.hasPhysicalItems) {
    const addr = payload.shippingAddress;
    if (!addr || !addr.street?.trim() || !addr.city?.trim() || !addr.province?.trim() || !addr.postalCode?.trim()) {
      throw new Error('Alamat pengiriman lengkap wajib diisi untuk produk fisik.');
    }
  }

  const orderNumber = generateOrderNumber();
  const accessToken = generateOrderAccessToken();

  const newOrder = await prisma.$transaction(async (tx) => {
    // 1. Create Guest Order
    const order = await tx.order.create({
      data: {
        orderNumber,
        accessToken,
        userId: null,
        customerName: payload.customerName.trim(),
        customerEmail: payload.customerEmail.trim().toLowerCase(),
        customerPhone: payload.customerPhone.trim(),
        status: 'PENDING',
        subtotalAmount: calculation.subtotal,
        discountAmount: calculation.discountAmount,
        shippingFee: calculation.shippingFee,
        totalAmount: calculation.total,
        customerNotes: payload.customerNotes,
        shippingAddressJson: calculation.hasPhysicalItems && payload.shippingAddress
          ? (payload.shippingAddress as any)
          : undefined,
      },
    });

    // 2. Create OrderItems (Snapshots)
    for (const item of calculation.items) {
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          productType: item.productType,
          sku: item.sku,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
        },
      });
    }

    // 3. Create Shipment if physical products are present
    if (calculation.hasPhysicalItems) {
      await tx.shipment.create({
        data: {
          orderId: order.id,
          courier: 'JNE',
          service: 'REG',
          status: 'PENDING',
          shippingFee: calculation.shippingFee,
        },
      });
    }

    // 4. Record Coupon Usage if coupon applied
    if (calculation.couponCode) {
      const coupon = await tx.coupon.findUnique({ where: { code: calculation.couponCode } });
      if (coupon) {
        await tx.couponUsage.create({
          data: {
            couponId: coupon.id,
            orderId: order.id,
            userId: null,
            discountApplied: calculation.discountAmount,
          },
        });
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
    }

    // 5. Create Manual Payment record (DANA / QRIS)
    await tx.payment.create({
      data: {
        orderId: order.id,
        provider: 'MANUAL',
        paymentMethod: 'DANA / QRIS',
        status: 'PENDING',
        amount: calculation.total,
      },
    });

    return order;
  });

  return {
    orderId: newOrder.id,
    orderNumber: newOrder.orderNumber,
    accessToken,
    totalAmount: newOrder.totalAmount,
    paymentStatus: 'PENDING',
  };
}
