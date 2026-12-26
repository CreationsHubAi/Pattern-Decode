import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Check, Eye, Globe, Heading, Plus, Trash2, Type } from "lucide-react";
import TopBar from "@/components/shell/TopBar";
import { Empty, Spinner, StandingChip } from "@/components/Bits";
import { BlockView, SourceList } from "@/components/ReportBlocks";
import { useAuth } from "@/lib/AuthContext";
import { block, citations } from "@/lib/reportModel";
import { deleteReport, loadReport, loadTopic, saveReport } from "@/lib/topicApi";

const PICKS = [
  { id: "claims", label: "Claims" },
  { id: "quotes", label: "Quotes" },
  { id: "photos", label: "Photos" },
  { id: "footage", label: "Footage" },
];

function Picker({ topic, onInsert }) {
  const [tab, setTab] = useState("claims");
  const add = "flex w-full items-start gap-2.5 rounded-xl border border-border p-2.5 text-left text-[13px] leading-snug transition-colors hover:border-primary/50 hover:bg-secondary/50";
  return (
    <div className="panel flex max-h-[calc(100dvh-112px)] flex-col p-4">
      <h2 className="text-sm font-semibold">Insert from the topic</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Each item brings its sources with it.</p>
      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
        {PICKS.map((item) => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`pill h-8 px-3 ${tab === item.id ? "pill-on" : ""}`}>{item.label}</button>)}
      </div>
      <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {tab === "claims" ? (topic.claims || []).map((claim) => (
          <button key={claim.id} type="button" className={add} onClick={() => onInsert(block.claim(topic, claim))}>
            <Plus className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 flex-1">{claim.text}</span>
            <StandingChip standing={claim.standing} />
          </button>
        )) : null}
        {tab === "quotes" ? (topic.sources || []).flatMap((doc) => (doc.passages || []).map((passage, index) => (
          <button key={`${doc.id}${index}`} type="button" className={add} onClick={() => onInsert(block.quote(doc, passage))}>
            <Plus className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0"><span className="line-clamp-3">“{passage.text}”</span><span className="mt-1 block truncate text-xs text-muted-foreground">{doc.title}</span></span>
          </button>
        ))) : null}
        {tab === "photos" ? (
          <div className="grid grid-cols-2 gap-2">
            {(topic.images || []).map((image) => (
              <button key={image.id} type="button" onClick={() => onInsert(block.image(image))} className="overflow-hidden rounded-xl border border-border text-left hover:border-primary/50">
                <img src={image.thumb} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <span className="block truncate p-2 text-xs">{image.title}</span>
              </button>
            ))}
          </div>
        ) : null}
        {tab === "footage" ? (topic.videos || []).map((video) => (
          <button key={video.id} type="button" className={add} onClick={() => onInsert(block.video(video))}>
            <Plus className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0"><span className="line-clamp-2">{video.title}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{video.publisher}</span></span>
          </button>
        )) : null}
        {(tab === "photos" && !(topic.images || []).length) || (tab === "footage" && !(topic.videos || []).length) ? <p className="text-[13px] text-muted-foreground">This topic has none yet. You can add some from its Contribute tab.</p> : null}
      </div>
    </div>
  );
}

// The report editor. Write in your own words, insert evidence from the topic, publish.
export default function ReportEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [report, setReport] = useState(undefined);
  const [topic, setTopic] = useState(null);
  const [saved, setSaved] = useState("saved");
  const timer = useRef(null);

  useEffect(() => {
    let alive = true;
    loadReport(id)
      .then(async (found) => {
        if (!alive) return;
        setReport(found);
        if (found?.topic_slug) setTopic(await loadTopic(found.topic_slug).catch(() => null));
      })
      .catch(() => alive && setReport(null));
    return () => {
      alive = false;
    };
  }, [id]);

  const cited = useMemo(() => citations(report?.blocks), [report]);

  // Changes are saved a moment after you stop typing.
  const change = (patch) => {
    setReport((current) => {
      const next = { ...current, ...patch };
      setSaved("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        saveReport(id, { title: next.title, subtitle: next.subtitle, author_name: next.author_name, blocks: next.blocks, status: next.status })
          .then(() => setSaved("saved"))
          .catch(() => setSaved("failed"));
      }, 700);
      return next;
    });
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  if (report === undefined) {
    return <div className="min-h-screen"><TopBar /><div className="flex justify-center pt-24 text-muted-foreground"><Spinner className="h-5 w-5" /></div></div>;
  }
  if (!report || (user && report.created_by_id && report.created_by_id !== user.id)) {
    return <div className="min-h-screen"><TopBar /><main className="mx-auto max-w-xl px-4 pt-16"><Empty title="This report cannot be edited">Only its author can edit a report.</Empty></main></div>;
  }

  const blocks = report.blocks || [];
  const setBlock = (blockId, patch) => change({ blocks: blocks.map((item) => (item.id === blockId ? { ...item, ...patch } : item)) });
  const move = (index, by) => {
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    change({ blocks: next });
  };
  const remove = async () => {
    if (!window.confirm("Delete this report for good?")) return;
    await deleteReport(id);
    navigate(`/t/${report.topic_slug}/reports`);
  };
  const published = report.status === "published";

  return (
    <div className="min-h-screen">
      <TopBar subtitle="Report editor" />
      <div className="no-print sticky top-16 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
          <Link to={`/t/${report.topic_slug}/reports`} className="pill">Back to the topic</Link>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
            {saved === "saving" ? <><Spinner className="h-3.5 w-3.5" /> Saving…</> : saved === "failed" ? <span className="text-destructive">Could not save. Keep this tab open and try again.</span> : <><Check className="h-3.5 w-3.5 text-st-established" /> Saved</>}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <button type="button" onClick={remove} className="pill text-destructive"><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete</button>
            <Link to={`/report/${id}`} className="pill"><Eye className="h-4 w-4" aria-hidden="true" /> {published ? "View page" : "Preview"}</Link>
            <button type="button" onClick={() => change({ status: published ? "draft" : "published" })} className={`pill ${published ? "" : "pill-on"}`}>
              <Globe className="h-4 w-4" aria-hidden="true" /> {published ? "Unpublish" : "Publish"}
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-24 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="panel p-5 sm:p-8">
            <input value={report.title || ""} onChange={(event) => change({ title: event.target.value })} placeholder="Title" aria-label="Title" maxLength={200} className="w-full bg-transparent text-3xl font-semibold tracking-tight placeholder:text-muted-foreground/50 focus:outline-none" />
            <input value={report.subtitle || ""} onChange={(event) => change({ subtitle: event.target.value })} placeholder="A one-line summary (optional)" aria-label="Subtitle" maxLength={300} className="mt-2 w-full bg-transparent text-lg text-muted-foreground placeholder:text-muted-foreground/50 focus:outline-none" />
            <input value={report.author_name || ""} onChange={(event) => change({ author_name: event.target.value })} placeholder="Your name as it should appear" aria-label="Author name" maxLength={80} className="mt-2 w-full bg-transparent text-sm text-muted-foreground placeholder:text-muted-foreground/50 focus:outline-none" />

            <div className="mt-4 border-t border-border">
              <AnimatePresence initial={false}>
                {blocks.map((item, index) => (
                  <motion.div key={item.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="group relative">
                    <div className="absolute -right-2 top-3 z-10 flex gap-0.5 rounded-full border border-border bg-card p-0.5 opacity-100 shadow-sm transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <button type="button" disabled={index === 0} onClick={() => move(index, -1)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" disabled={index === blocks.length - 1} onClick={() => move(index, 1)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => change({ blocks: blocks.filter((b) => b.id !== item.id) })} className="flex h-7 w-7 items-center justify-center rounded-full text-destructive hover:bg-muted" aria-label="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    {item.type === "heading" ? (
                      <input value={item.text} onChange={(event) => setBlock(item.id, { text: event.target.value })} placeholder="Heading" aria-label="Heading" className="mt-8 w-full bg-transparent text-2xl font-semibold tracking-tight placeholder:text-muted-foreground/50 focus:outline-none" />
                    ) : item.type === "text" ? (
                      <textarea
                        value={item.text}
                        onChange={(event) => setBlock(item.id, { text: event.target.value })}
                        placeholder="Write in your own words…"
                        aria-label="Paragraph"
                        rows={Math.max(3, Math.ceil((item.text || "").length / 80) + (item.text || "").split("\n").length - 1)}
                        className="mt-4 w-full resize-none rounded-lg bg-transparent text-[17px] leading-[1.75] placeholder:text-muted-foreground/50 focus:bg-muted/40 focus:outline-none"
                      />
                    ) : <BlockView item={item} numberOf={cited.numberOf} />}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div className="mt-8 flex flex-wrap gap-2">
                <button type="button" onClick={() => change({ blocks: [...blocks, block.text("")] })} className="pill"><Type className="h-4 w-4" aria-hidden="true" /> Add text</button>
                <button type="button" onClick={() => change({ blocks: [...blocks, block.heading("")] })} className="pill"><Heading className="h-4 w-4" aria-hidden="true" /> Add heading</button>
              </div>
            </div>
            <SourceList list={cited.list} />
          </div>
        </div>
        <aside className="lg:sticky lg:top-[124px] lg:self-start">
          {topic ? <Picker topic={topic} onInsert={(item) => change({ blocks: [...blocks, item] })} /> : <div className="panel p-4 text-sm text-muted-foreground">The topic behind this report could not be loaded, so nothing can be inserted from it right now.</div>}
        </aside>
      </main>
    </div>
  );
}
