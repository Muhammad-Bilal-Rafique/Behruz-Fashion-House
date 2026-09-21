"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Phone, Globe, Sparkles, Truck, Package } from "lucide-react";
import { WhatsAppIcon, InstagramIcon } from "@/components/shared/social-icons";
import { useStoreSettings } from "@/components/providers/store-settings-provider";

interface AnnouncementItem {
  icon: React.ElementType;
  content: React.ReactNode;
  href?: string;
  isExternal?: boolean;
}

export function TopAnnouncementBar() {
  const [isPaused, setIsPaused] = useState(false);
  const settings = useStoreSettings();

  const rawWaNumber = (settings.whatsappNumber || "923354623733").replace(/\D/g, "");
  const waDisplayNumber = settings.whatsappDisplayNumber || "+92 335 462 3733";

  const whatsappInquiryUrl = `https://wa.me/${rawWaNumber}?text=${encodeURIComponent(
    "Hello Behruz Fashion House, I would like to inquire about your articles."
  )}`;

  const internationalOrderUrl = `https://wa.me/${rawWaNumber}?text=${encodeURIComponent(
    "Hello Behruz Fashion House, I would like to place an international order."
  )}`;

  const announcements: AnnouncementItem[] = [
    {
      icon: Globe,
      content: (
        <span className="inline-flex items-center gap-1.5">
          <span>For international orders</span>
          <Package className="w-3 h-3 text-neutral-400 inline shrink-0" aria-hidden="true" />
          <span>please place your order via WhatsApp</span>
          <WhatsAppIcon className="w-3 h-3 text-[#25D366] fill-current inline shrink-0" />
          <span className="text-white font-medium">{waDisplayNumber}</span>
        </span>
      ),
      href: internationalOrderUrl,
      isExternal: true,
    },
    {
      icon: Phone,
      content: (
        <span className="inline-flex items-center gap-1.5">
          <span>Order & Inquiries:</span>
          <WhatsAppIcon className="w-3 h-3 text-[#25D366] fill-current inline shrink-0" />
          <span className="text-white font-medium">{waDisplayNumber}</span>
        </span>
      ),
      href: whatsappInquiryUrl,
      isExternal: true,
    },
    {
      icon: Truck,
      content: (
        <span className="inline-flex items-center gap-1.5">
          <span>Cash on Delivery Available Across Pakistan</span>
        </span>
      ),
      href: "/faqs",
    },
    {
      icon: Sparkles,
      content: (
        <span className="inline-flex items-center gap-1.5">
          <span>Luxury Pret & Handcrafted Couture Articles</span>
        </span>
      ),
      href: "/shop",
    },
  ];

  return (
    <aside
      aria-label="Store Announcements"
      className="relative w-full h-8 sm:h-9 bg-[#0C0C0C] text-neutral-300 border-b border-white/10 overflow-hidden flex items-center select-none text-[11px] sm:text-xs tracking-wider z-50 group"
    >
      {/* Center/Left Announcement Marquee Section */}
      <div
        className="relative flex-1 h-full overflow-hidden flex items-center"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Left & Right gradient edge fades for smooth marquee blending */}
        <div
          className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 sm:w-14 bg-gradient-to-r from-[#0C0C0C] to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 sm:w-14 bg-gradient-to-l from-[#0C0C0C] to-transparent z-10"
          aria-hidden="true"
        />

        {/* Continuously moving marquee track */}
        <div className="flex w-full overflow-hidden">
          <div
            className={`flex items-center shrink-0 whitespace-nowrap will-change-transform ${
              isPaused ? "[animation-play-state:paused]" : ""
            }`}
            style={{
              animation: "announcementScroll 30s linear infinite",
            }}
          >
            {/* Render 4 repeated sets so loop is unbroken and seamless on any screen resolution */}
            {[0, 1, 2, 3].map((setIndex) => (
              <div key={setIndex} className="flex items-center shrink-0">
                {announcements.map((item, idx) => {
                  const IconComponent = item.icon;
                  const itemInner = (
                    <span className="inline-flex items-center gap-1.5 px-3 sm:px-5 hover:text-white transition-colors cursor-pointer py-1">
                      <IconComponent
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF3154] shrink-0"
                        strokeWidth={2}
                      />
                      <span className="font-medium">{item.content}</span>
                    </span>
                  );

                  return (
                    <React.Fragment key={`${setIndex}-${idx}`}>
                      {item.href ? (
                        item.isExternal ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline underline-offset-4 flex items-center"
                          >
                            {itemInner}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="hover:underline underline-offset-4 flex items-center"
                          >
                            {itemInner}
                          </Link>
                        )
                      ) : (
                        itemInner
                      )}
                      {/* Elegant diamond divider */}
                      <span
                        className="text-white/25 text-[8px] sm:text-[9px] px-1 select-none"
                        aria-hidden="true"
                      >
                        ◆
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Quick Utility Icons (A few essential icons: WhatsApp, Instagram, Track Order) */}
      <div className="relative z-20 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 bg-[#0C0C0C] shrink-0 border-l border-white/10 h-full">
        {/* WhatsApp Helpline */}
        <a
          href={whatsappInquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`WhatsApp Helpline (${waDisplayNumber})`}
          aria-label="Contact us on WhatsApp"
          className="text-neutral-400 hover:text-[#25D366] transition-colors p-1 flex items-center justify-center rounded-sm hover:bg-white/5"
        >
          <WhatsAppIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
        </a>

        {/* Instagram */}
        <a
          href="https://www.instagram.com/behruzfashionhouse/"
          target="_blank"
          rel="noopener noreferrer"
          title="Follow us on Instagram"
          aria-label="Follow Behruz Fashion House on Instagram"
          className="text-neutral-400 hover:text-[#FF3154] transition-colors p-1 flex items-center justify-center rounded-sm hover:bg-white/5"
        >
          <InstagramIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
        </a>

        {/* Track Order */}
        <Link
          href="/track-order"
          title="Track Your Order"
          aria-label="Track Your Order"
          className="text-neutral-400 hover:text-white transition-colors p-1 flex items-center gap-1.5 rounded-sm hover:bg-white/5"
        >
          <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
          <span className="hidden md:inline text-[10px] tracking-wider uppercase font-medium text-neutral-400 hover:text-white">
            Track
          </span>
        </Link>
      </div>

      <style jsx global>{`
        @keyframes announcementScroll {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </aside>
  );
}

export default TopAnnouncementBar;
