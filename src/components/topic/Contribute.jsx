import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CircleAlert, CircleCheck, FileUp, Link2, LogIn, Network, PlusCircle, ShieldCheck, Trash2 } from "lucide-react";
import { PageTitle, Spinner, StandingChip, Tag } from "@/components/Bits";
import { useAuth } from "@/lib/AuthContext";
import { ENTITY, sourceFrom } from "@/lib/standing";
import { loginPath } from "@/lib/theme";
import { contribute, uploadFile } from "@/lib/topicApi";

const KINDS = [
  { id: "link", label: "A link", icon: Link2, text: "A page, article, record or video on the web." },
  { id: "file", label: "A scan, photo or PDF", icon: FileUp, text: "Something that is not online: a letter, a report, a photograph." },
  { id: "connection", label: "A connection", icon: Network, text: "A line on the map between two people, places or things." },
];

const CHECKS = {
  link: ["The page has to open.", "Any words you quote must be on the page, exactly as you typed them.", "Opinion pieces and social posts are kept as leads only."],
  file: ["The file has to be a readable image or PDF.", "It appears straight away, marked as contributed.", "Its origin cannot be checked, so it can back a claim but cannot establish one on its own."],
  connection: ["It has to cite a source already in this topic.", "With one source it shows as a lead; with two independent sources it is on the record."],
};

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium">{label}</span>
      {hint ? <span className="ml-1.5 text-xs text-muted-foreground">{hint}</span> : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

function EndPicker({ label, entities, value, onChange }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Field label={label}>
        <select className="field" value={value.id} onChange={(event) => onChange({ ...value, id: event.target.value })}>
          <option value="">Something new…</option>
          {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.label}</option>)}
        </select>
      </Field>
      {!value.id ? (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field label="Its name"><input className="field" value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} maxLength={90} /></Field>
          <Field label="Kind">
            <select className="field" value={value.type} onChange={(event) => onChange({ ...value, type: event.target.value })}>
              {Object.entries(ENTITY).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
          </Field>
        </div>
      ) : null}
    </div>
  );
}

const EMPTY_END = { id: "", name: "", type: "person" };

// Adding to a topic. Nothing waits for a person to approve it: each addition is checked
// automatically, and what passes updates the whole topic at once.
export default function Contribute({ topic, onTopic, onSelect }) {
  const { isAuthenticated, user } = useAuth();
  const [kind, setKind] = useState("link");
  const [form, setForm] = useState({ url: "", quote: "", title: "", author: "", date: "", text: "", provenance: "", note: "", relation: "", source_id: "" });
  const [ends, setEnds] = useState({ from: EMPTY_END, to: EMPTY_END });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const example = topic.id === "example";
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);
    try {
      let body = { topic_id: topic.id, kind, note: form.note };
      if (kind === "link") body = { ...body, url: form.url, quote: form.quote, title: form.title, author: form.author, date: form.date };
      if (kind === "file") {
        if (!file) throw new Error("Choose the scan, photo or PDF to upload.");
        if (file.size > 15 * 1024 * 1024) throw new Error("That file is over 15 MB. Use a smaller scan or photo.");
        setBusy("Uploading the file…");
        const file_url = await uploadFile(file);
        body = { ...body, file_url, title: form.title, author: form.author, date: form.date, text: form.text, provenance: form.provenance };
      }
      if (kind === "connection") body = { ...body, from: ends.from, to: ends.to, relation: form.relation, source_id: form.source_id };
      setBusy(kind === "connection" ? "Adding it to the map…" : "Checking it and working out what it bears on…");
      const out = await contribute(body);
      onTopic(out.topic);
      setResult(out);
      setForm({ url: "", quote: "", title: "", author: "", date: "", text: "", provenance: "", note: "", relation: "", source_id: "" });
      setEnds({ from: EMPTY_END, to: EMPTY_END });
      setFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const takeBack = async (entry) => {
    setError("");
    setBusy("Taking it back…");
    try {
      const out = await contribute({ topic_id: topic.id, kind: "remove", contribution_id: entry.id });
      onTopic(out.topic);
      setResult(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const contributions = [...(topic.contributions || [])].reverse();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle icon={PlusCircle} title="Add to this topic">
        Found a record, a letter, a photograph or a report that is not here? Add it. It is checked automatically, goes in straight away, and every claim's standing is worked out again with it included.
      </PageTitle>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="panel p-5">
          <div className="grid gap-2 sm:grid-cols-3">
            {KINDS.map((item) => (
              <button key={item.id} type="button" onClick={() => { setKind(item.id); setError(""); }} className={`rounded-xl border p-3.5 text-left transition-colors ${kind === item.id ? "border-primary bg-secondary" : "border-border hover:bg-muted"}`} aria-pressed={kind === item.id}>
                <item.icon className={`h-5 w-5 ${kind === item.id ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
                <div className="mt-2 text-sm font-semibold">{item.label}</div>
                <div className="mt-0.5 text-xs leading-snug text-muted-foreground">{item.text}</div>
              </button>
            ))}
          </div>

          {example ? (
            <p className="mt-5 rounded-xl border border-border bg-muted/50 p-4 text-sm leading-relaxed text-muted-foreground">This is the worked example, so it cannot be added to. Start a topic of your own from the search bar and you can add to that one.</p>
          ) : !isAuthenticated ? (
            <div className="mt-5 flex flex-col items-start gap-3 rounded-xl border border-border bg-muted/50 p-4">
              <p className="text-sm leading-relaxed">Sign in to add to this topic. Your name is shown next to what you add.</p>
              <a href={loginPath()} className="btn"><LogIn className="h-4 w-4" aria-hidden="true" /> Sign in</a>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              {kind === "link" ? (
                <>
                  <Field label="Web address"><input className="field" type="url" required value={form.url} onChange={set("url")} placeholder="https://…" /></Field>
                  <Field label="The passage that matters" hint="copied exactly from the page (optional)">
                    <textarea className="field min-h-[96px]" value={form.quote} onChange={set("quote")} maxLength={600} />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Title" hint="optional"><input className="field" value={form.title} onChange={set("title")} maxLength={200} /></Field>
                    <Field label="Author or body" hint="optional"><input className="field" value={form.author} onChange={set("author")} maxLength={160} /></Field>
                    <Field label="Date" hint="optional"><input className="field" value={form.date} onChange={set("date")} placeholder="YYYY-MM-DD" maxLength={40} /></Field>
                  </div>
                </>
              ) : null}
              {kind === "file" ? (
                <>
                  <Field label="The file" hint="JPEG, PNG, GIF, WebP or PDF, up to 15 MB">
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp,application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} className="field file:mr-3 file:rounded-full file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-sm file:font-medium file:text-primary" />
                  </Field>
                  <Field label="What it is"><input className="field" required value={form.title} onChange={set("title")} placeholder="Letter from … to …, 12 March 1964" maxLength={200} /></Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Who wrote or made it" hint="optional"><input className="field" value={form.author} onChange={set("author")} maxLength={160} /></Field>
                    <Field label="Its date" hint="optional"><input className="field" value={form.date} onChange={set("date")} placeholder="YYYY-MM-DD" maxLength={40} /></Field>
                  </div>
                  <Field label="What it says" hint="type out the part that matters, or describe what the photo shows">
                    <textarea className="field min-h-[120px]" required minLength={40} value={form.text} onChange={set("text")} maxLength={4000} />
                  </Field>
                  <Field label="Where it came from" hint="how you came to have it (optional, shown to readers)"><input className="field" value={form.provenance} onChange={set("provenance")} maxLength={300} /></Field>
                </>
              ) : null}
              {kind === "connection" ? (
                <>
                  <EndPicker label="From" entities={topic.entities || []} value={ends.from} onChange={(value) => setEnds({ ...ends, from: value })} />
                  <Field label="How they are connected" hint='a few words: "funded", "wrote to", "was a member of"'><input className="field" required value={form.relation} onChange={set("relation")} maxLength={80} /></Field>
                  <EndPicker label="To" entities={topic.entities || []} value={ends.to} onChange={(value) => setEnds({ ...ends, to: value })} />
                  <Field label="The source that records it">
                    <select className="field" required value={form.source_id} onChange={set("source_id")}>
                      <option value="">Choose a source…</option>
                      {(topic.sources || []).map((doc) => <option key={doc.id} value={doc.id}>{doc.title.slice(0, 70)} ({sourceFrom(doc)})</option>)}
                    </select>
                  </Field>
                </>
              ) : null}
              <Field label="A note for other researchers" hint="optional"><input className="field" value={form.note} onChange={set("note")} maxLength={300} /></Field>

              {error ? <p role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm leading-relaxed text-destructive"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}</p> : null}
              <button type="submit" className="btn" disabled={Boolean(busy)}>
                {busy ? <><Spinner /> {busy}</> : <>Check it and add it <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
              </button>
            </form>
          )}

          <AnimatePresence>
            {result?.added ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-xl border border-st-established/30 bg-st-established/10 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-st-established"><CircleCheck className="h-5 w-5" aria-hidden="true" /> Added: {result.added.title}</div>
                {result.moved?.length ? (
                  <>
                    <p className="mt-2 text-[13px]">It changed where {result.moved.length} claim{result.moved.length === 1 ? "" : "s"} stand{result.moved.length === 1 ? "s" : ""}:</p>
                    <ul className="mt-2 space-y-2">
                      {result.moved.map((claim) => (
                        <li key={claim.id}>
                          <button type="button" onClick={() => onSelect({ type: "claim", id: claim.id })} className="flex w-full flex-wrap items-center gap-2 rounded-lg bg-card p-2.5 text-left text-[13px]">
                            <span className="min-w-0 flex-1">{claim.text}</span>
                            {claim.from === "new" ? <Tag>New</Tag> : <StandingChip standing={claim.from} />}
                            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                            <StandingChip standing={claim.to} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-2 text-[13px] text-muted-foreground">It is now part of the topic. No claim's standing moved: it either bears on none of them directly, or a second independent source is still needed.</p>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <aside className="space-y-4">
          <div className="panel p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" /> How it is checked</h3>
            <ul className="mt-3 space-y-2">
              {CHECKS[kind].map((line) => <li key={line} className="flex gap-2 text-[13px] leading-relaxed text-muted-foreground"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{line}</li>)}
            </ul>
            <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">Report an allegation as an allegation, and name who makes it. Do not add private information about living people who are not public figures.</p>
          </div>
          <div className="panel p-5">
            <h3 className="text-sm font-semibold">Added by researchers ({contributions.length})</h3>
            {contributions.length ? (
              <ul className="mt-3 space-y-3">
                {contributions.map((entry) => (
                  <li key={entry.id} className="text-[13px]">
                    <div className="font-medium leading-snug">{entry.title}</div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{entry.by_name} · {String(entry.date || "").slice(0, 10)}</span>
                      {user && (entry.by_id === user.id || user.role === "admin") ? (
                        <button type="button" onClick={() => takeBack(entry)} disabled={Boolean(busy)} className="inline-flex items-center gap-1 text-destructive hover:underline"><Trash2 className="h-3 w-3" aria-hidden="true" /> Take back</button>
                      ) : null}
                    </div>
                    {entry.note ? <div className="mt-1 text-xs italic text-muted-foreground">“{entry.note}”</div> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-[13px] text-muted-foreground">Nothing yet. Be the first.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
