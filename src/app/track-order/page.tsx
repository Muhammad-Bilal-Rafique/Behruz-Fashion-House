import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";
import TrackOrderView from "@/components/track-order/track-order-view";

export const metadata: Metadata = {
  title: "Track Your Order | Behruz Fashion House",
  description:
    "Check real-time order status, advance payment verification, progress, and courier dispatch for your Behruz Fashion House order.",
  openGraph: {
    title: "Track Your Order | Behruz Fashion House",
    description:
      "Check real-time order status, advance payment verification, progress, and courier dispatch for your Behruz Fashion House order.",
  },
};

function TrackOrderLoadingFallback() {
  return (
    <div className="max-w-xl mx-auto border border-border/60 bg-card p-8 rounded-xs shadow-xs text-center">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">
        Loading Tracking Interface...
      </p>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-[#FF3154]/20 selection:text-[#FF3154]">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 w-full">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 sm:mb-10">
          <ol className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-foreground transition-colors">
                Home
              </Link>
            </li>
            <li className="text-muted-foreground/40">/</li>
            <li aria-current="page" className="text-foreground font-medium">
              Track Order
            </li>
          </ol>
        </nav>

        {/* Dynamic Tracking Form & Results */}
        <Suspense fallback={<TrackOrderLoadingFallback />}>
          <TrackOrderView />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
