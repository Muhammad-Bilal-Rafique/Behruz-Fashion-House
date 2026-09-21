"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Phone, Globe, CreditCard, Sparkles } from "lucide-react";

interface AnnouncementItem {
  icon: React.ElementType;
  text: string;
  href?: string;
  isExternal?: boolean;
}

const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    icon: Globe,
    text: "For international order 📦 please place your order via WhatsApp +923354623733",
    href: "https://wa.me/923354623733?text=Hello%20Behruz%20Fashion%20House%2C%20I%20would%20like%20to%20place%20an%20international%20order.",
    isExternal: true,
  },
  {
    icon: Phone,
    text: "Order & Inquiries: +92 335 462 3733",
    href: "https://wa.me/923354623733?text=Hello%20Behruz%20Fashion%20House%2C%20I%20would%20like%20to%20inquire%20about%20your%20articles.",
    isExternal: true,
  },
  {
    icon: CreditCard,
    text: "Cash on Delivery Available Across Pakistan",
    href: "/faqs",
  },
  {
    icon: Sparkles,
    text: "Luxury Pret & Handcrafted Couture Articles",
    href: "/shop",
  },
];

export function TopAnnouncementBar() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <aside
      aria-label="Store Announcements"
      className="relative w-full h-8 sm:h-9 bg-[#0C0C0C] text-neutral-200 border-b border-white/10 overflow-hidden flex items-center select-none text-[11px] sm:text-xs tracking-wider z-50 group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Left & Right luxury gradient edge fades */}
      <div
        className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 sm:w-16 bg-gradient-to-r from-[#0C0C0C] to-transparent z-10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 sm:w-16 bg-gradient-to-l from-[#0C0C0C] to-transparent z-10"
        aria-hidden="true"
      />

      {/* Continuously moving marquee track */}
      <div className="flex w-full overflow-hidden">
        <div
          className={`flex items-center shrink-0 whitespace-nowrap will-change-transform ${
            isPaused ? "[animation-play-state:paused]" : ""
          }`}
          style={{
            animation: "announcementScroll 28s linear infinite",
          }}
        >
          {/* Render 4 repeated sets so loop is unbroken and seamless on any screen resolution */}
          {[0, 1, 2, 3].map((setIndex) => (
            <div key={setIndex} className="flex items-center shrink-0">
              {ANNOUNCEMENTS.map((item, idx) => {
                const IconComponent = item.icon;
                const content = (
                  <span className="inline-flex items-center gap-1.5 px-4 sm:px-6 hover:text-white transition-colors cursor-pointer py-1">
                    <IconComponent className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF3154] shrink-0" strokeWidth={2} />
                    <span className="font-medium">{item.text}</span>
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
                          className="hover:underline underline-offset-4"
                        >
                          {content}
                        </a>
                      ) : (
                        <Link href={item.href} className="hover:underline underline-offset-4">
                          {content}
                        </Link>
                      )
                    ) : (
                      content
                    )}
                    {/* Elegant diamond divider */}
                    <span className="text-white/30 text-[9px] px-1 select-none" aria-hidden="true">
                      ◆
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </div>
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
