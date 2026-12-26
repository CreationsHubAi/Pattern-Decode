import React from "react";
import SiteHeader from "@/components/SiteHeader";

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader showNew={false} />
      <div className="mx-auto w-full max-w-md px-4 py-10">
        <div className="mb-6">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-foreground">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className="panel p-5 sm:p-6">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}
