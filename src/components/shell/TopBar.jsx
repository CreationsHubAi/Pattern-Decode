import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, LogOut, Moon, Search, Sun, Telescope } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { loginPath, useTheme } from "@/lib/theme";

export function Logo({ size = 40 }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"
      style={{ width: size, height: size }}
    >
      <Telescope style={{ width: size * 0.5, height: size * 0.5 }} aria-hidden="true" />
    </span>
  );
}

export default function TopBar({ subtitle = "Research any theory against the sources" }) {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  const [dark, setDark] = useTheme();
  const [query, setQuery] = useState("");
  const input = useRef(null);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 3) return;
    setQuery("");
    navigate(`/investigate?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-5">
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Truth, home">
          <Logo />
          <span className="hidden min-w-0 sm:block">
            <span className="block text-[17px] font-semibold leading-tight">Truth</span>
            <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
          </span>
        </Link>

        <form onSubmit={submit} className="relative ml-1 min-w-0 flex-1 sm:max-w-md" role="search">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            ref={input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Look into a theory…"
            aria-label="Look into a theory"
            className="h-10 w-full rounded-full border border-transparent bg-muted pl-10 pr-12 text-sm placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">⌘K</kbd>
        </form>

        <div className="ml-auto flex items-center gap-1.5">
          <Link to="/t/example" className="pill hidden md:inline-flex">See an example</Link>
          <button type="button" onClick={() => setDark(!dark)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label={dark ? "Use light theme" : "Use dark theme"}>
            {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          {isAuthenticated ? (
            <button type="button" onClick={() => logout()} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Sign out">
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <a href={loginPath()} className="pill pill-soft">
              <LogIn className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Sign in</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
