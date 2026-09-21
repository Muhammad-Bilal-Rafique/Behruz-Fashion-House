"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  CheckCircle2,
  Clock,
  Truck,
  AlertCircle,
  PackageCheck,
  Scissors,
  Copy,
  Check,
  CreditCard,
  MapPin,
  Calendar,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/social-icons";
import { useStoreSettings } from "@/components/providers/store-settings-provider";

interface TrackedItem {
  name: string;
  size: string;
  quantity: number;
  image?: string;
  price?: number;
  itemTotal?: number;
}

interface TrackedOrder {
  orderNumber: string;
  customerName: string;
  city: string;
  province: string;
  country: string;
  orderStatus: string;
  paymentStatus: string;
  advancePaymentStatus: string;
  advanceAmount: number;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  remainingAmount: number;
  deliveryEstimate: string;
  createdAt: string;
  items: TrackedItem[];
}

export function TrackOrderView() {
  const searchParams = useSearchParams();
  const settings = useStoreSettings();

  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [copied, setCopied] = useState(false);

  // WhatsApp settings
  const rawWaNumber = (settings.whatsappNumber || "923354623733").replace(/\D/g, "");
  const waDisplayNumber = settings.whatsappDisplayNumber || "+92 335 462 3733";

  // Perform tracking query
  const executeTrack = useCallback(
    async (orderNumToSearch: string, phoneToSearch: string) => {
      const cleanOrder = orderNumToSearch.trim();
      const cleanPhone = phoneToSearch.trim();

      if (!cleanOrder || !cleanPhone) {
        setError("Please enter both your Order Reference Number and Phone Number.");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/orders/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderNumber: cleanOrder, phone: cleanPhone }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || "No matching order found. Please verify your reference and phone number.");
          setOrder(null);
        } else {
          setOrder(data.order);
        }
      } catch (err) {
        console.error("Tracking lookup error:", err);
        setError("Unable to connect to order server. Please check your network and try again.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Auto-fill and optionally auto-search from query params (e.g. ?order=BFH-XXX&phone=0300...)
  useEffect(() => {
    const paramOrder = searchParams.get("order") || searchParams.get("orderNumber") || "";
    const paramPhone = searchParams.get("phone") || "";

    if (paramOrder) setOrderNumber(paramOrder);
    if (paramPhone) setPhone(paramPhone);

    if (paramOrder && paramPhone) {
      executeTrack(paramOrder, paramPhone);
    }
  }, [searchParams, executeTrack]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeTrack(orderNumber, phone);
  };

  const handleCopyOrderNumber = () => {
    if (!order) return;
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Timeline Step Definitions
  const statusSteps = [
    { key: "awaiting_advance", label: "Awaiting Advance", icon: Clock },
    { key: "confirmed", label: "Confirmed", icon: ShieldCheck },
    { key: "processing", label: "Tailoring & Crafting", icon: Scissors },
    { key: "dispatched", label: "Dispatched", icon: Truck },
    { key: "delivered", label: "Delivered", icon: PackageCheck },
  ];

  const getStepIndex = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "cancelled") return -1;
    if (s === "awaiting_advance" || s === "pending") return 0;
    if (s === "confirmed") return 1;
    if (s === "processing") return 2;
    if (s === "dispatched" || s === "shipped") return 3;
    if (s === "delivered") return 4;
    return 0;
  };

  const currentStep = order ? getStepIndex(order.orderStatus) : 0;
  const isCancelled = order?.orderStatus === "cancelled";

  // WhatsApp Pre-filled links
  const whatsappProofUrl = order
    ? `https://wa.me/${rawWaNumber}?text=${encodeURIComponent(
        `Hello Behruz Fashion House, I have placed Order #${order.orderNumber}. Here is my PKR ${order.advanceAmount.toLocaleString()} advance payment proof for verification.`
      )}`
    : `https://wa.me/${rawWaNumber}`;

  const whatsappInquiryUrl = order
    ? `https://wa.me/${rawWaNumber}?text=${encodeURIComponent(
        `Hello Behruz Fashion House, I have an inquiry regarding my Order #${order.orderNumber}.`
      )}`
    : `https://wa.me/${rawWaNumber}`;

  return (
    <div className="space-y-8 sm:space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-[10px] uppercase tracking-[0.25em] text-primary font-semibold block mb-2.5">
          Real-Time Tracking
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-normal text-foreground tracking-tight">
          Track Your Order
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-3 font-light leading-relaxed">
          Follow your luxury couture pieces from bespoke tailoring to doorstep delivery across Pakistan and worldwide.
        </p>
      </div>

      {/* Lookup Card */}
      <div className="max-w-xl mx-auto border border-border/80 bg-card/60 backdrop-blur-xs p-6 sm:p-8 rounded-xs shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="orderNumInput"
              className="block text-[11px] uppercase tracking-wider font-semibold text-foreground mb-1.5"
            >
              Order Reference Number
            </label>
            <div className="relative">
              <input
                id="orderNumInput"
                type="text"
                placeholder="e.g. BFH-2609-A4B1"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full h-11 px-3.5 text-sm font-mono tracking-wider border border-border bg-background rounded-xs focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary uppercase placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-muted-foreground/60 transition-colors"
                required
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Found in your order confirmation screen or email notification.
            </p>
          </div>

          <div>
            <label
              htmlFor="phoneInput"
              className="block text-[11px] uppercase tracking-wider font-semibold text-foreground mb-1.5"
            >
              Phone Number (used at checkout)
            </label>
            <input
              id="phoneInput"
              type="tel"
              placeholder="e.g. 03291234567 or +92 329 1234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 text-sm border border-border bg-background rounded-xs focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary placeholder:text-muted-foreground/60 transition-colors"
              required
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Used to securely verify your identity before showing order status.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xs flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 animate-in fade-in duration-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{error}</div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-primary text-white text-xs uppercase tracking-[0.22em] font-medium hover:bg-primary/90 transition-all flex items-center justify-center gap-2 rounded-xs shadow-xs cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Locating Order...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Check Order Status</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Order Status Display */}
      {order && (
        <div className="border border-border/80 bg-card rounded-xs shadow-xs overflow-hidden divide-y divide-border/60 animate-in fade-in-50 duration-300">
          {/* Order Header Summary */}
          <div className="p-6 sm:p-8 bg-muted/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                  Order Reference
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderNumber}
                  title="Copy reference code"
                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                >
                  {copied ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                      <Check className="w-3 h-3" /> Copied
                    </span>
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              <h2 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-0.5">
                #{order.orderNumber}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-muted-foreground/70" />
                  <span>
                    {order.customerName} &bull; {order.city}, {order.province}
                  </span>
                </span>
                {order.createdAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-muted-foreground/70" />
                    <span>
                      {new Date(order.createdAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="sm:text-right flex flex-col sm:items-end">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                Current Status
              </span>
              <div className="mt-1.5">
                {isCancelled ? (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-red-500/15 text-red-600 border border-red-500/30 rounded-xs">
                    Cancelled
                  </span>
                ) : order.orderStatus === "delivered" ? (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-emerald-600 text-white rounded-xs">
                    Delivered
                  </span>
                ) : order.orderStatus === "dispatched" ? (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-blue-600 text-white rounded-xs">
                    Dispatched
                  </span>
                ) : order.orderStatus === "processing" ? (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-indigo-600 text-white rounded-xs">
                    In Tailoring
                  </span>
                ) : order.orderStatus === "confirmed" ? (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-[#FF3154] text-white rounded-xs">
                    Order Confirmed
                  </span>
                ) : (
                  <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-amber-500 text-white rounded-xs">
                    Awaiting Advance
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Timeline / Progress Stepper */}
          <div className="p-6 sm:p-8">
            <h3 className="text-xs uppercase tracking-widest text-foreground font-semibold mb-6 flex items-center justify-between">
              <span>Order Progress Timeline</span>
              {order.deliveryEstimate && (
                <span className="text-[11px] font-normal lowercase tracking-normal text-muted-foreground">
                  est. delivery: <strong className="text-foreground capitalize">{order.deliveryEstimate}</strong>
                </span>
              )}
            </h3>

            {isCancelled ? (
              <div className="p-5 bg-red-500/5 border border-red-500/20 rounded-xs text-center">
                <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-2" />
                <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
                  This order has been cancelled
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  If you have questions regarding this cancellation or would like to re-order, please contact our
                  support team on WhatsApp.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {statusSteps.map((step, idx) => {
                  const isCompleted = idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  const StepIcon = step.icon;

                  return (
                    <div
                      key={step.key}
                      className={`p-3.5 sm:p-4 border rounded-xs text-center flex flex-col items-center justify-center transition-all ${
                        isCurrent
                          ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                          : isCompleted
                          ? "border-border bg-muted/40 text-foreground"
                          : "border-border/40 text-muted-foreground/60 opacity-50 bg-background"
                      }`}
                    >
                      <div className="mb-2">
                        {isCompleted ? (
                          <CheckCircle2
                            className={`w-5 h-5 ${isCurrent ? "text-primary" : "text-emerald-600"}`}
                          />
                        ) : (
                          <StepIcon className="w-5 h-5 text-muted-foreground/60" />
                        )}
                      </div>
                      <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-bold leading-tight">
                        {step.label}
                      </span>
                      <span className="text-[9px] uppercase tracking-widest text-muted-foreground mt-1 font-medium">
                        {isCurrent ? "Current" : isCompleted ? "Completed" : "Pending"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Advance Payment Action Callout if Pending */}
          {!isCancelled &&
            (order.advancePaymentStatus === "pending" || order.orderStatus === "awaiting_advance") && (
              <div className="p-6 sm:p-8 bg-amber-500/10 border-l-4 border-amber-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs uppercase tracking-wider font-bold text-amber-900 dark:text-amber-200">
                      Advance Payment Verification Required
                    </h4>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed max-w-xl">
                    Your articles are reserved. To verify your order and begin tailoring, please send your{" "}
                    <strong className="font-sans font-bold tabular-nums text-foreground">
                      PKR {order.advanceAmount.toLocaleString()}
                    </strong>{" "}
                    bank / JazzCash deposit screenshot via WhatsApp.
                  </p>
                </div>
                <a
                  href={whatsappProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] text-white text-xs font-semibold uppercase tracking-wider rounded-xs hover:bg-[#25D366]/90 transition-colors shadow-xs"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-current" />
                  <span>Send Advance Proof</span>
                </a>
              </div>
            )}

          {/* Payment & Pricing Breakdown */}
          <div className="p-6 sm:p-8 bg-muted/10">
            <h3 className="text-xs uppercase tracking-widest text-foreground font-semibold mb-4">
              Payment &amp; Billing Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-background border border-border/80 rounded-xs">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1 font-medium">
                  Total Order Value
                </span>
                <span className="font-sans text-base sm:text-lg font-bold text-foreground tabular-nums tracking-tight">
                  PKR {order.totalAmount?.toLocaleString()}
                </span>
              </div>

              <div className="p-3.5 bg-background border border-border/80 rounded-xs">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1 font-medium">
                  Advance Payment
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-sans text-base sm:text-lg font-bold text-primary tabular-nums tracking-tight">
                    PKR {order.advanceAmount?.toLocaleString()}
                  </span>
                  <span
                    className={`text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded-xs ${
                      order.advancePaymentStatus === "verified"
                        ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                    }`}
                  >
                    {order.advancePaymentStatus}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-background border border-border/80 rounded-xs">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1 font-medium">
                  Remaining on Delivery (COD)
                </span>
                <span className="font-sans text-base sm:text-lg font-bold text-foreground tabular-nums tracking-tight">
                  PKR {order.remainingAmount?.toLocaleString()}
                </span>
              </div>

              <div className="p-3.5 bg-background border border-border/80 rounded-xs">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1 font-medium">
                  Estimated Delivery
                </span>
                <span className="font-sans text-xs sm:text-sm font-semibold text-foreground block mt-0.5">
                  {order.deliveryEstimate || "3–5 business days"}
                </span>
              </div>
            </div>
          </div>

          {/* Items in Order */}
          <div className="p-6 sm:p-8 space-y-4">
            <h3 className="text-xs uppercase tracking-widest text-foreground font-semibold">
              Items in this Order ({order.items.length})
            </h3>
            <div className="divide-y divide-border/60 border border-border/80 rounded-xs overflow-hidden">
              {order.items.map((it, idx) => (
                <div key={idx} className="p-4 flex items-center justify-between gap-4 bg-background">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {it.image && (
                      <div className="relative w-12 h-16 sm:w-14 sm:h-18 bg-muted shrink-0 overflow-hidden rounded-xs border border-border/60">
                        <Image
                          src={it.image}
                          alt={it.name}
                          fill
                          className="object-cover"
                          sizes="60px"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{it.name}</p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground font-medium">
                        <span className="px-1.5 py-0.5 bg-muted rounded-xs uppercase tracking-wider text-[10px]">
                          Size: {it.size}
                        </span>
                        <span>&bull;</span>
                        <span>
                          Qty: <span className="font-sans tabular-nums font-semibold">{it.quantity}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {it.itemTotal ? (
                    <div className="text-right shrink-0">
                      <span className="font-sans text-xs sm:text-sm font-bold text-foreground tabular-nums">
                        PKR {it.itemTotal.toLocaleString()}
                      </span>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* Support Footer Action */}
          <div className="p-6 sm:p-8 bg-muted/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Need help or wish to request an adjustment?
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Our concierge team is available on WhatsApp ({waDisplayNumber}) 10:00 AM – 10:00 PM PKT.
              </p>
            </div>
            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#25D366] text-white text-xs font-medium uppercase tracking-wider rounded-xs hover:bg-[#25D366]/90 transition-colors shadow-xs"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
              <span>Contact WhatsApp Helpline</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrackOrderView;
