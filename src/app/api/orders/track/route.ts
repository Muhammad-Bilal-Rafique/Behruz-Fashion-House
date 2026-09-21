import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/connect";
import Order from "@/models/Order";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phoneNumbersMatch(inputPhone: string, orderPhone: string): boolean {
  const cleanInput = (inputPhone || "").replace(/\D/g, "");
  const cleanOrder = (orderPhone || "").replace(/\D/g, "");
  if (!cleanInput || !cleanOrder) return false;
  if (cleanInput === cleanOrder) return true;

  // Normalize Pakistani prefixes (0092, +92, 92, leading 0)
  const stripPrefix = (num: string) => num.replace(/^(?:0092|92|0)/, "");
  const p1 = stripPrefix(cleanInput);
  const p2 = stripPrefix(cleanOrder);
  if (p1 && p2 && p1 === p2) return true;

  // If one ends with the other (at least 7 digits)
  if (cleanInput.length >= 7 && cleanOrder.length >= 7) {
    if (cleanInput.endsWith(cleanOrder) || cleanOrder.endsWith(cleanInput)) return true;
    // Check last 7 digits (local mobile subscriber number in Pakistan)
    if (cleanInput.slice(-7) === cleanOrder.slice(-7)) return true;
  }

  return false;
}

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "track_ip";
    const rateLimit = checkRateLimit(`track_${clientIp}`, 20, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many tracking lookups. Please wait a few minutes before trying again.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawOrderNum = String(body.orderNumber || "").trim();
    const orderNumber = rawOrderNum.replace(/^[#\s]+/, "").trim().toUpperCase();
    const phone = String(body.phone || "").trim();

    if (!orderNumber) {
      return NextResponse.json(
        { success: false, error: "Please enter your Order Reference Number (e.g. BFH-2609-XXXX)." },
        { status: 400 }
      );
    }

    const cleanInputDigits = phone.replace(/\D/g, "");
    if (!cleanInputDigits || cleanInputDigits.length < 7) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid phone number (at least 7 digits) used at checkout." },
        { status: 400 }
      );
    }

    await connectDB();

    // 1. First attempt exact match
    let order: any = await Order.findOne({ orderNumber }).lean();

    // 2. Fallback attempt: space-normalized or case-insensitive regex
    if (!order) {
      const compactOrderNum = orderNumber.replace(/\s+/g, "");
      order = await Order.findOne({
        orderNumber: { $regex: new RegExp(`^${escapeRegex(compactOrderNum)}$`, "i") },
      }).lean();
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: "No order found matching this Order Number. Please check your reference code.",
        },
        { status: 404 }
      );
    }

    // Verify phone number match
    const orderPhone = order.customer?.phone || "";
    if (!phoneNumbersMatch(phone, orderPhone)) {
      return NextResponse.json(
        {
          success: false,
          error: "The phone number does not match our records for this order.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        customerName: order.customer.name,
        city: order.customer.city,
        province: order.customer.province,
        country: order.customer.country || "Pakistan",
        orderStatus: order.orderStatus,
        paymentStatus: order.payment?.status || "pending",
        advancePaymentStatus: order.payment?.advancePaymentStatus || "pending",
        advanceAmount: order.pricing?.advanceAmount ?? 1000,
        subtotal: order.pricing?.subtotal ?? 0,
        shippingFee: order.pricing?.shippingFee ?? 0,
        totalAmount: order.pricing?.total ?? 0,
        remainingAmount: order.pricing?.remainingAmount ?? 0,
        deliveryEstimate: order.shipping?.deliveryEstimate || "3–5 business days",
        createdAt: order.createdAt,
        items: (order.items || []).map((it: any) => ({
          name: it.name,
          size: it.size,
          quantity: it.quantity,
          image: it.image,
          price: it.price,
          itemTotal: it.itemTotal,
        })),
      },
    });
  } catch (error: any) {
    console.error("Order tracking API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to track order. Please try again later." },
      { status: 500 }
    );
  }
}
