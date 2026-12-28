import React from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { STANDING, toneColor } from "@/lib/standing";
import { cn } from "@/lib/utils";

// A small coloured label. `tone` is one of the standing tones.
export function Tone({ tone = "lead", children, className, dot = true }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", className)}
      style={{ color: toneColor(tone), background: `hsl(var(--st-${tone}) / 0.12)` }}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: toneColor(tone) }} /> : null}
      {children}
    </span>
  );
}

export function StandingChip({ standing, className }) {
  const meta = STANDING[standing] || STANDING.lead;
  return <Tone tone={meta.tone} className={className}>{meta.label}</Tone>;
}

export function Tag({ children, className }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground", className)}>
      {children}
    </span>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} aria-label="Loading" />;
}

export function Out({ href, children, className }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className={cn("inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline", className)}>
      {children} <ExternalLink className="h-3 w-3" aria-hidden="true" />
    </a>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-12 text-center">
      {Icon ? (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      ) : null}
      <h3 className="text-base font-semibold">{title}</h3>
      {children ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{children}</p> : null}
    </div>
  );
}

export function PageTitle({ icon: Icon, title, children, actions }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h2 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight">
          {Icon ? <Icon className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" /> : null}
          {title}
        </h2>
        {children ? <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{children}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

// The lines of inquiry of one round of digging deeper, with how many sources each turned up.
export function DigLines({ lines }) {
  if (!lines?.length) return null;
  return (
    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
      {lines.map((line) => (
        <li key={line.title} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12.5px]">
          <span className="min-w-0 flex-1 truncate font-medium">{line.title}</span>
          {line.found === null ? <Spinner className="h-3.5 w-3.5 text-primary" /> : <span className="shrink-0 text-[11px] text-muted-foreground">{line.found} found</span>}
        </li>
      ))}
    </ul>
  );
}
