import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileSearch, GitBranch, PenLine, PlayCircle, Search, Shuffle, Sparkles } from "lucide-react";
import TopBar, { Logo } from "@/components/shell/TopBar";
import { Spinner, Tone } from "@/components/Bits";
import { STANDING, STANDING_ORDER } from "@/lib/standing";
import { listTopics } from "@/lib/topicApi";
import { SAMPLE_TOPIC } from "@/lib/sampleTopic";

const STEPS = [
  { icon: FileSearch, title: "1. It does the digging", text: "Documents, photos and footage are found on both sides of the theory, and every quotation is checked against its page." },
  { icon: GitBranch, title: "2. You see how it connects", text: "People, records, dates and places are drawn as a map you can explore, with where each claim stands today." },
  { icon: PenLine, title: "3. Add to it, write it up", text: "Add sources you have found, look for number patterns, and publish a report or a video pack." },
];

const FILTERS = [
  { id: "all", label: "All topics" },
  { id: "open", label: "Most open questions" },
  { id: "established", label: "Most established" },
  { id: "recent", label: "Recently updated" },
];

function TopicCard({ topic, index }) {
  const counts = topic.counts || {};
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04 }}>
      <Link to={`/t/${topic.slug}`} className="panel group flex h-full flex-col p-5 transition-shadow hover:shadow-[0_4px_16px_rgba(60,64,67,0.12)]">
        <h3 className="text-[15px] font-semibold leading-snug group-hover:text-primary">{topic.title}</h3>
        {topic.where_it_stands ? (
          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{topic.where_it_stands}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
          {STANDING_ORDER.filter((key) => counts[key]).map((key) => (
            <Tone key={key} tone={STANDING[key].tone}>{counts[key]} {STANDING[key].label.toLowerCase()}</Tone>
          ))}
        </div>
      </Link>
    </motion.div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [topics, setTopics] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let alive = true;
    listTopics().then((found) => alive && setTopics(found)).catch(() => alive && setTopics([]));
    return () => {
      alive = false;
    };
  }, []);

  const all = useMemo(() => [...(topics || []), SAMPLE_TOPIC], [topics]);
  const shown = useMemo(() => {
    const list = [...all];
    const count = (topic, key) => topic.counts?.[key] || 0;
    if (filter === "open") list.sort((a, b) => count(b, "lead") + count(b, "conflicted") - count(a, "lead") - count(a, "conflicted"));
    if (filter === "established") list.sort((a, b) => count(b, "established") - count(a, "established"));
    if (filter === "recent") list.sort((a, b) => String(b.updated_date || b.created_date || "").localeCompare(String(a.updated_date || a.created_date || "")));
    return list;
  }, [all, filter]);

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length >= 3) navigate(`/investigate?q=${encodeURIComponent(q)}`);
  };

  const surprise = () => {
    const pick = all[Math.floor(Math.random() * all.length)];
    navigate(`/t/${pick.slug}`);
  };

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <Logo size={56} />
          <div className="mt-4 text-[13px] font-semibold uppercase tracking-[0.18em] text-primary">Truth</div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-[44px]">What do you want to look into?</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Name a theory. Truth finds the documents, photos and footage, maps how they connect, and shows where each claim
            stands today, so you can spend your time thinking instead of searching.
          </p>

          <form onSubmit={submit} className="relative mt-8 w-full max-w-2xl" role="search">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type a theory, an event or a question…"
              aria-label="The theory to look into"
              className="h-14 w-full rounded-2xl border-2 border-primary/50 bg-card pl-14 pr-36 text-base shadow-[0_2px_10px_rgba(26,115,232,0.10)] placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
            <button type="submit" disabled={query.trim().length < 3} className="btn absolute right-2 top-1/2 -translate-y-1/2">
              Investigate <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/t/example" className="pill pill-ink"><PlayCircle className="h-4 w-4" aria-hidden="true" /> See a worked example</Link>
            <button type="button" onClick={surprise} className="pill pill-soft"><Shuffle className="h-4 w-4" aria-hidden="true" /> Surprise me</button>
          </div>
        </motion.section>

        <section className="mx-auto mt-12 grid max-w-4xl gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <motion.div key={step.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + index * 0.07 }} className="panel p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary"><step.icon className="h-4 w-4" aria-hidden="true" /></span>
                <h2 className="text-sm font-semibold">{step.title}</h2>
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">{step.text}</p>
            </motion.div>
          ))}
        </section>

        <section className="mt-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Sparkles className="h-5 w-5 text-primary" aria-hidden="true" /> Open topics</h2>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
              {FILTERS.map((item) => (
                <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`pill ${filter === item.id ? "pill-on" : ""}`}>{item.label}</button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Topics are shared. Anyone can read them, and anyone signed in can add a source.</p>
          {topics === null ? (
            <div className="mt-8 flex justify-center text-muted-foreground"><Spinner className="h-5 w-5" /></div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((topic, index) => <TopicCard key={topic.id} topic={topic} index={index} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
