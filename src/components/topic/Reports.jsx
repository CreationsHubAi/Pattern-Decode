import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clapperboard, Download, FileText, LogIn, PenLine } from "lucide-react";
import { PageTitle, Spinner, Tag } from "@/components/Bits";
import { useAuth } from "@/lib/AuthContext";
import { byId } from "@/lib/standing";
import { downloadMediaList, downloadVideoPack, outline } from "@/lib/reportModel";
import { loginPath } from "@/lib/theme";
import { buildVideoPack, createReport, listReports, myDrafts } from "@/lib/topicApi";

function ReportRow({ report, draft }) {
  return (
    <Link to={draft ? `/report/${report.id}/edit` : `/report/${report.id}`} className="panel flex items-center justify-between gap-3 p-4 hover:border-primary/40">
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-semibold">{report.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{[report.author_name, String(report.updated_date || report.created_date || "").slice(0, 10)].filter(Boolean).join(" · ")}</span>
      </span>
      {draft ? <Tag>Draft</Tag> : null}
    </Link>
  );
}

// Where research turns into something to publish: a report page, or a kit for a video.
export default function Reports({ topic, onTopic }) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [reports, setReports] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const example = topic.id === "example";
  const pack = topic.video_pack?.revision === topic.revision ? topic.video_pack : null;

  useEffect(() => {
    let alive = true;
    listReports(topic.id).then((found) => alive && setReports(found)).catch(() => alive && setReports([]));
    myDrafts(topic.id, user?.id).then((found) => alive && setDrafts(found)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [topic.id, user?.id]);

  const write = async () => {
    setBusy("report");
    setError("");
    try {
      const report = await createReport({
        topic_id: topic.id, topic_slug: topic.slug, topic_title: topic.title,
        title: topic.title, subtitle: "", author_name: user?.full_name || "", status: "draft", blocks: outline(topic),
      });
      navigate(`/report/${report.id}/edit`);
    } catch (err) {
      setError(err.message || "The report could not be started.");
      setBusy("");
    }
  };

  const makePack = async () => {
    setBusy("pack");
    setError("");
    try {
      const out = await buildVideoPack(topic.id);
      onTopic({ ...topic, video_pack: out.video_pack });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const needsAccount = (label, action, icon) => (
    example ? <p className="text-[13px] text-muted-foreground">Not available on the worked example. Start a topic of your own to use it.</p>
      : !isAuthenticated ? <a href={loginPath()} className="btn"><LogIn className="h-4 w-4" aria-hidden="true" /> Sign in to {label.toLowerCase()}</a>
        : <button type="button" onClick={action} disabled={Boolean(busy)} className="btn">{busy ? <Spinner /> : icon} {label}</button>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle icon={PenLine} title="Reports and video">
        Turn this topic into something you can publish. Everything you insert keeps its source, so your citations write themselves.
      </PageTitle>
      {error ? <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold"><FileText className="h-5 w-5 text-primary" aria-hidden="true" /> Write a report</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">Starts from an outline of what is on the record, what is disputed and what is still open. Add your own words, insert claims, quotes, photos and footage, then publish it as a public page with numbered sources.</p>
          <div className="mt-4">{needsAccount("Write a report", write, <PenLine className="h-4 w-4" aria-hidden="true" />)}</div>
          {drafts.length ? (
            <div className="mt-5 space-y-2">
              <h4 className="eyebrow">Your drafts</h4>
              {drafts.map((report) => <ReportRow key={report.id} report={report} draft />)}
            </div>
          ) : null}
        </section>

        <section className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold"><Clapperboard className="h-5 w-5 text-primary" aria-hidden="true" /> Video pack</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">A script outline and shot list written from this topic's own sources, plus a list of every photo, clip and document with its credit and licence.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {pack ? (
              <button type="button" onClick={() => downloadVideoPack(topic, pack)} className="btn"><Download className="h-4 w-4" aria-hidden="true" /> Script and shot list</button>
            ) : needsAccount("Build the video pack", makePack, <Clapperboard className="h-4 w-4" aria-hidden="true" />)}
            <button type="button" onClick={() => downloadMediaList(topic)} className="btn-ghost"><Download className="h-4 w-4" aria-hidden="true" /> Media list (CSV)</button>
          </div>
          {busy === "pack" ? <p className="mt-3 text-xs text-muted-foreground">Writing the outline and shot list. This takes up to a minute.</p> : null}
        </section>
      </div>

      {pack ? (
        <section className="panel mt-5 p-5">
          <div className="eyebrow">Working title</div>
          <h3 className="mt-1 text-lg font-semibold">{pack.working_title}</h3>
          <p className="mt-3 rounded-xl bg-secondary/60 p-3.5 text-[14px] leading-relaxed"><span className="font-semibold text-primary">Hook:</span> {pack.hook}</p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="eyebrow mb-2">Script outline</h4>
              <ol className="space-y-3">
                {pack.sections.map((section, index) => (
                  <li key={index} className="rounded-xl border border-border p-3.5">
                    <div className="text-[14px] font-semibold">{index + 1}. {section.title}</div>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{section.narration}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h4 className="eyebrow mb-2">Shot list ({pack.shots.length})</h4>
              <ol className="space-y-2">
                {pack.shots.map((shot, index) => {
                  const media = byId([...(topic.images || []), ...(topic.videos || [])], shot.media);
                  return (
                    <li key={index} className="flex gap-3 rounded-xl border border-border p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{index + 1}</span>
                      {media?.thumb ? <img src={media.thumb} alt="" className="h-12 w-16 shrink-0 rounded-md object-cover" loading="lazy" /> : null}
                      <div className="min-w-0 text-[13px] leading-snug">
                        <div className="font-medium">{shot.visual}</div>
                        {shot.on_screen_text ? <div className="mt-0.5 text-primary">On screen: {shot.on_screen_text}</div> : null}
                        <div className="mt-0.5 text-muted-foreground">{shot.narration}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      <section className="mt-8">
        <h3 className="eyebrow mb-3">Published reports on this topic{reports ? ` (${reports.length})` : ""}</h3>
        {reports === null ? <Spinner className="text-muted-foreground" /> : reports.length ? (
          <div className="grid gap-3 md:grid-cols-2">{reports.map((report) => <ReportRow key={report.id} report={report} />)}</div>
        ) : <p className="text-sm text-muted-foreground">None yet. Yours could be the first.</p>}
      </section>
    </div>
  );
}
