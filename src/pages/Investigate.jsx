import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Check, CircleAlert, Film, Globe, Image as ImageIcon, Layers, MessagesSquare, Scale, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import TopBar from "@/components/shell/TopBar";
import { DigLines, Spinner } from "@/components/Bits";
import { digDeeper, investigateStep } from "@/lib/topicApi";

const LANES = [
  { id: "for", label: "The case for", icon: ThumbsUp, hint: "Records the theory rests on" },
  { id: "against", label: "The case against", icon: ThumbsDown, hint: "The established account" },
  { id: "social", label: "Posts and threads", icon: MessagesSquare, hint: "X, Reddit, forums and blogs" },
  { id: "archive", label: "Scanned originals", icon: Archive, hint: "Books and reports from the time" },
  { id: "footage", label: "Footage", icon: Film, hint: "Video with a known origin" },
  { id: "images", label: "Archive photos", icon: ImageIcon, hint: "Commons, Openverse, Library of Congress" },
  { id: "webimages", label: "Photos across the web", icon: Globe, hint: "X, Getty Images, the press, collections" },
];

const STAGES = [
  { id: "plan", label: "Frame the question" },
  { id: "gather", label: "Gather sources" },
  { id: "check", label: "Check every quote" },
  { id: "weigh", label: "Weigh the claims" },
  { id: "deepen", label: "Dig into each part" },
];

const DIG_TEXT = {
  plan: "Working out which parts of the subject have not been covered yet…",
  gather: "Searching each part on its own…",
  check: "Opening the new pages and checking each quotation…",
  weigh: "Reading the new sources and adding the claims, people and dates they record…",
  sum: "Rewriting where the theory stands…",
};

function Stepper({ stage }) {
  const at = STAGES.findIndex((item) => item.id === stage);
  return (
    <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
      {STAGES.map((item, index) => {
        const done = index < at;
        const now = index === at;
        return (
          <li key={item.id} className="flex items-center gap-2">
            <span className={`flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${now ? "border-transparent bg-primary text-primary-foreground" : done ? "border-st-established/30 bg-st-established/10 text-st-established" : "border-border bg-card text-muted-foreground"}`}>
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : now ? <Spinner /> : <span className="text-xs">{index + 1}</span>}
              {item.label}
            </span>
            {index < STAGES.length - 1 ? <span className="hidden h-px w-5 bg-border sm:block" /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function Lane({ lane, state }) {
  const items = state?.found || [];
  return (
    <div className="panel flex min-h-[180px] flex-col p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary"><lane.icon className="h-4 w-4" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{lane.label}</div>
          <div className="truncate text-xs text-muted-foreground">{lane.hint}</div>
        </div>
        {state?.status === "done" ? (
          <span className="rounded-full bg-st-established/10 px-2 py-0.5 text-[11px] font-semibold text-st-established">{items.length} found</span>
        ) : state?.status === "failed" ? (
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">none</span>
        ) : state?.status === "running" ? (
          <Spinner className="text-primary" />
        ) : null}
      </div>
      <ul className="mt-3 space-y-1.5">
        <AnimatePresence>
          {items.map((item, index) => (
            <motion.li
              key={`${item.title}${index}`}
              initial={{ opacity: 0, x: -10, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ delay: index * 0.08, type: "spring", stiffness: 260, damping: 24 }}
              className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5"
            >
              {item.thumb ? <img src={item.thumb} alt="" className="h-7 w-7 shrink-0 rounded object-cover" loading="lazy" /> : null}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium">{item.title}</span>
                {item.from ? <span className="block truncate text-[11px] text-muted-foreground">{item.from}</span> : null}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
        {state?.status === "running" && !items.length ? (
          [0, 1, 2].map((n) => <li key={n} className="h-9 animate-pulse rounded-lg bg-muted" style={{ animationDelay: `${n * 150}ms` }} />)
        ) : null}
      </ul>
    </div>
  );
}

// The investigation, step by step, so the reader watches the topic being built.
export default function Investigate() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = (params.get("q") || "").trim();
  const [stage, setStage] = useState("plan");
  const [topic, setTopic] = useState(null);
  const [lanes, setLanes] = useState({});
  const [checked, setChecked] = useState(null);
  const [error, setError] = useState("");
  const [dig, setDig] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || query.length < 3) return;
    started.current = true;
    const setLane = (id, value) => setLanes((current) => ({ ...current, [id]: { ...current[id], ...value } }));

    (async () => {
      try {
        const begun = await investigateStep({ step: "start", query });
        if (begun.existing) {
          navigate(`/t/${begun.topic.slug}?found=1`, { replace: true });
          return;
        }
        setTopic(begun.topic);
        setStage("gather");
        const id = begun.topic.id;
        const results = await Promise.all(LANES.map(async (lane) => {
          setLane(lane.id, { status: "running" });
          try {
            const out = await investigateStep({ step: "gather", topic_id: id, part: lane.id });
            setLane(lane.id, { status: "done", found: out.found || [] });
            return true;
          } catch {
            setLane(lane.id, { status: "failed", found: [] });
            return false;
          }
        }));
        if (!results[0] && !results[1]) throw new Error("The searches did not return anything this time. Try again in a moment.");
        setStage("check");
        setChecked(await investigateStep({ step: "check", topic_id: id }));
        setStage("weigh");
        await investigateStep({ step: "weigh", topic_id: id });
        // The first pass covers the theory as a whole. A second round digs into its separate
        // parts. If that round fails, the topic is still there and can be dug into later.
        setStage("deepen");
        await digDeeper(id, (progress) => setDig((current) => ({ ...current, ...progress }))).catch(() => null);
        navigate(`/t/${begun.topic.slug}?new=1`, { replace: true });
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [query, navigate]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="eyebrow text-primary">Investigating</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{query || "Nothing to look into"}</h1>
          <AnimatePresence>
            {topic?.question ? (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">The question being tested:</span> {topic.question}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>

        {query.length < 3 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">Go back and <Link to="/" className="text-primary hover:underline">name a theory</Link> to look into.</p>
        ) : error ? (
          <div role="alert" className="panel mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 p-6 text-center">
            <CircleAlert className="h-6 w-6 text-destructive" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{error}</p>
            <Link to="/" className="btn-ghost">Back to the start</Link>
          </div>
        ) : (
          <>
            <div className="mt-7"><Stepper stage={stage} /></div>

            {topic?.terms?.length ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5 flex flex-wrap justify-center gap-1.5">
                {topic.terms.map((term, index) => (
                  <motion.span key={term} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.06 }} className="rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground">{term}</motion.span>
                ))}
              </motion.div>
            ) : null}

            <AnimatePresence mode="wait">
              {stage === "plan" ? (
                <motion.p key="plan" exit={{ opacity: 0 }} className="mt-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Spinner /> Turning the theory into a neutral question and search terms…
                </motion.p>
              ) : null}
            </AnimatePresence>

            {stage !== "plan" ? (
              <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {LANES.map((lane, index) => (
                  <motion.div key={lane.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
                    <Lane lane={lane} state={lanes[lane.id]} />
                  </motion.div>
                ))}
              </div>
            ) : null}

            {stage === "check" || stage === "weigh" || stage === "deepen" ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel mx-auto mt-5 max-w-3xl p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                  {checked ? `${checked.sources.length} sources opened and checked` : "Opening every page and checking each quotation against it…"}
                  {!checked ? <Spinner className="ml-auto text-primary" /> : null}
                </div>
                {checked ? (
                  <>
                    <p className="mt-1.5 text-[13px] text-muted-foreground">
                      {checked.sources.reduce((sum, source) => sum + source.confirmed, 0)} quotations confirmed on the page
                      {checked.dropped ? `, ${checked.dropped} dead link${checked.dropped === 1 ? "" : "s"} dropped` : ""}
                      {checked.videos ? `, ${checked.videos} clips` : ""}{checked.images ? `, ${checked.images} photos` : ""}.
                    </p>
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {checked.sources.map((source, index) => (
                        <motion.li key={source.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.04 }} className="flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs">
                          <Check className={`h-3 w-3 ${source.confirmed ? "text-st-established" : "text-muted-foreground"}`} aria-hidden="true" />
                          {source.from}
                        </motion.li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </motion.div>
            ) : null}

            {stage === "deepen" ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel mx-auto mt-3 max-w-3xl p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
                  {DIG_TEXT[dig?.stage] || DIG_TEXT.plan}
                  <Spinner className="ml-auto text-primary" />
                </div>
                <DigLines lines={dig?.lines} />
                <p className="mt-3 text-xs text-muted-foreground">The first pass is saved. This round takes two to three minutes and adds the detail: named projects, people, cases and dates.</p>
              </motion.div>
            ) : null}

            {stage === "weigh" ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel mx-auto mt-3 max-w-3xl p-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <Scale className="h-5 w-5 text-primary" aria-hidden="true" />
                  Splitting the theory into its claims and weighing each one…
                  <Spinner className="ml-auto text-primary" />
                </div>
                <div className="mt-3 space-y-2">
                  {[92, 78, 85, 64].map((width, n) => <div key={n} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${width}%`, animationDelay: `${n * 140}ms` }} />)}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">This is the longest step. It usually takes under a minute.</p>
              </motion.div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
