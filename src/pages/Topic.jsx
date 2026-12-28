import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Globe2, Hash, Images, Info, Network, PenLine, PlusCircle, Scale, X } from "lucide-react";
import TopBar from "@/components/shell/TopBar";
import { Empty, Spinner, Tone } from "@/components/Bits";
import MapSection from "@/components/map/MapSection";
import Claims from "@/components/topic/Claims";
import Timeline from "@/components/topic/Timeline";
import WorldMap from "@/components/topic/WorldMap";
import Evidence from "@/components/topic/Evidence";
import Patterns from "@/components/topic/Patterns";
import Reports from "@/components/topic/Reports";
import Contribute from "@/components/topic/Contribute";
import DetailPanel from "@/components/topic/DetailPanel";
import DigDeeper from "@/components/topic/DigDeeper";
import Tour from "@/components/topic/Tour";
import { STANDING, STANDING_ORDER } from "@/lib/standing";
import { loadTopic } from "@/lib/topicApi";

const SECTIONS = [
  { id: "map", label: "Map", icon: Network, fill: true },
  { id: "timeline", label: "Timeline", icon: CalendarDays },
  { id: "world", label: "World map", icon: Globe2, fill: true },
  { id: "claims", label: "Claims", icon: Scale },
  { id: "evidence", label: "Evidence", icon: Images },
  { id: "patterns", label: "Patterns", icon: Hash },
  { id: "reports", label: "Reports & video", icon: PenLine },
  { id: "contribute", label: "Contribute", icon: PlusCircle },
];

// Which section shows a selected item when the selection was made somewhere else.
const HOME_OF = { event: "timeline", place: "world" };

export default function Topic() {
  const { slug, section = "map" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(undefined);
  const [selected, setSelected] = useState(null);
  const current = SECTIONS.find((item) => item.id === section) || SECTIONS[0];
  const notice = params.get("new") ? "new" : params.get("found") ? "found" : null;

  useEffect(() => {
    let alive = true;
    setTopic(undefined);
    setSelected(null);
    loadTopic(slug).then((found) => alive && setTopic(found)).catch(() => alive && setTopic(null));
    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (topic?.title) document.title = `${topic.title} · Truth`;
  }, [topic]);

  const select = useCallback((item) => {
    setSelected(item);
    const home = item && HOME_OF[item.type];
    if (home && section !== home && (section === "timeline" || section === "world")) navigate(`/t/${slug}/${home}`);
  }, [navigate, section, slug]);

  const toContribute = () => {
    setSelected(null);
    navigate(`/t/${slug}/contribute`);
  };

  if (topic === undefined) {
    return <div className="min-h-screen"><TopBar /><div className="flex justify-center pt-24 text-muted-foreground"><Spinner className="h-5 w-5" /></div></div>;
  }
  if (!topic || topic.status !== "ready") {
    return (
      <div className="min-h-screen"><TopBar />
        <main className="mx-auto max-w-xl px-4 pt-16">
          <Empty title={topic ? "This topic is still being built" : "That topic could not be found"}>
            {topic ? "Its sources are being gathered and checked. Try again in a minute." : "It may have been removed, or the address may be wrong."}
          </Empty>
          <div className="mt-4 text-center"><Link to="/" className="btn-ghost">Back to all topics</Link></div>
        </main>
      </div>
    );
  }

  const counts = topic.counts || {};
  const props = { topic, selected, onSelect: select, onTopic: setTopic };

  return (
    <div className={current.fill ? "flex h-dvh flex-col overflow-hidden" : "min-h-screen"}>
      <TopBar />
      <nav className="no-print no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 sm:px-5" aria-label="Sections of this topic">
        {SECTIONS.map((item) => {
          const on = item.id === current.id;
          return (
            <Link key={item.id} to={`/t/${slug}/${item.id}`} aria-current={on ? "page" : undefined} className={`flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[14px] font-medium transition-colors ${on ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
              <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="no-print flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2.5 sm:px-5">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold leading-tight">{topic.title}</h1>
          <p className="truncate text-xs text-muted-foreground">{topic.question}</p>
        </div>
        <div className="hidden shrink-0 gap-1.5 md:flex">
          {STANDING_ORDER.filter((key) => counts[key]).map((key) => <Tone key={key} tone={key}>{counts[key]} {STANDING[key].label.toLowerCase()}</Tone>)}
        </div>
        {topic.id && slug !== "example" ? <DigDeeper topic={topic} onTopic={setTopic} /> : null}
        <button type="button" onClick={() => setSelected({ type: "topic", id: "root" })} className="pill shrink-0"><Info className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Where it stands</span></button>
      </div>

      <AnimatePresence>
        {notice ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="no-print shrink-0 overflow-hidden border-b border-primary/20 bg-secondary">
            <div className="flex items-center gap-3 px-4 py-2.5 text-[13.5px] sm:px-5">
              <span className="flex-1">
                {notice === "new"
                  ? "Your topic is ready. Hover any card to trace its evidence, and open the Claims tab to see where each claim stands."
                  : "Someone has already looked into this, so here is the shared topic. If you have a source that is not in it, add it from the Contribute tab."}
              </span>
              <button type="button" onClick={() => setParams({}, { replace: true })} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-card" aria-label="Dismiss"><X className="h-4 w-4" /></button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className={current.fill ? "relative min-h-0 flex-1" : ""}>
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={current.fill ? "h-full" : ""}>
            {current.id === "map" ? <MapSection {...props} /> : null}
            {current.id === "timeline" ? <Timeline {...props} /> : null}
            {current.id === "world" ? <WorldMap {...props} /> : null}
            {current.id === "claims" ? <Claims {...props} /> : null}
            {current.id === "evidence" ? <Evidence {...props} /> : null}
            {current.id === "patterns" ? <Patterns {...props} /> : null}
            {current.id === "reports" ? <Reports {...props} /> : null}
            {current.id === "contribute" ? <Contribute {...props} /> : null}
          </motion.div>
        </AnimatePresence>
      </main>

      <DetailPanel topic={topic} selected={selected} onSelect={select} onContribute={toContribute} />
      <Tour />
    </div>
  );
}
