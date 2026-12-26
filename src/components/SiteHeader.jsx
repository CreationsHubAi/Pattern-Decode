import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

// The navy bar at the top of every screen. A case passes its section tabs as children.
export default function SiteHeader({ children, showNew = true, newLabel = "New" }) {
  return (
    <header className="sticky top-0 z-30 bg-primary text-primary-foreground print:hidden">
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-stretch gap-x-6 px-4 lg:px-6">
        <Link to="/" className="flex flex-1 items-center py-3 text-[17px] font-bold sm:flex-none">
          PatternDecoder
        </Link>
        {children ? <div className="order-3 flex w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">{children}</div> : <div className="hidden flex-1 sm:block" />}
        {showNew ? (
          <Link to="/" className="btn btn-sticker my-2 self-center">
            <Plus className="h-4 w-4" aria-hidden="true" /> {newLabel}
          </Link>
        ) : null}
      </div>
    </header>
  );
}
