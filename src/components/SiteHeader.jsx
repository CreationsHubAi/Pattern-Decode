import React from "react";
import { Link } from "react-router-dom";

function Sigil() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-9 w-9 shrink-0 text-primary"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="17.5" strokeOpacity="0.35" />
      <circle cx="20" cy="20" r="11" strokeOpacity="0.8" />
      <path d="M20 8.5 L30 26.5 L10 26.5 Z" strokeOpacity="0.55" />
      <circle cx="20" cy="20" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function SiteHeader({ right }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <Sigil />
          <div className="leading-none">
            <div className="font-heading text-[19px] tracking-wide">
              Pattern<span className="text-primary">Decoder</span>
            </div>
            <div className="label-xs mt-1 hidden text-muted-foreground/60 sm:block">Conspiracy theories, tested against the record</div>
          </div>
        </Link>
        {right}
      </div>
    </header>
  );
}