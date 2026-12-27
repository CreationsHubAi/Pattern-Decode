import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, EyeOff, FileText, Film, Image as ImageIcon, Images, Play, Upload, X } from "lucide-react";
import { Empty, Out, PageTitle, Tag, Tone } from "@/components/Bits";
import { FOOTAGE, KIND, byId, imageFrom, sourceFrom } from "@/lib/standing";

function Photo({ image, onOpen, index }) {
  const [broken, setBroken] = useState(false);
  const from = imageFrom(image);
  // A picture its site will not serve any more is left out rather than shown as a gap.
  if (broken) return null;
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(image)}
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(index, 8) * 0.03 }}
      className="panel group overflow-hidden text-left"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img src={image.thumb || image.file} alt={image.title} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        {from ? <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">{from}</span> : null}
      </div>
      <div className="p-3">
        <div className="line-clamp-2 text-[13px] font-medium leading-snug">{image.title}</div>
        <div className="mt-1 truncate text-[11px] text-muted-foreground">{[image.credit, image.date, image.license].filter(Boolean).join(" · ")}</div>
      </div>
    </motion.button>
  );
}

function Clip({ video, place }) {
  const [revealed, setRevealed] = useState(!video.graphic);
  const [playing, setPlaying] = useState(false);
  const status = FOOTAGE[video.verification] || FOOTAGE.unverified;
  const playable = Boolean(video.embed || video.file);
  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className="relative aspect-video bg-muted">
        {playing && video.embed ? (
          <iframe src={video.embed} title={video.title} className="h-full w-full" allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        ) : playing && video.file ? (
          <video src={video.file} controls autoPlay className="h-full w-full bg-black" />
        ) : (
          <>
            {video.thumb ? <img src={video.thumb} alt="" loading="lazy" className={`h-full w-full object-cover transition-[filter] ${revealed ? "" : "blur-2xl brightness-50"}`} /> : null}
            {!revealed ? (
              <button type="button" onClick={() => setRevealed(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-6 text-center text-white">
                <EyeOff className="h-5 w-5" aria-hidden="true" />
                <span className="text-sm font-semibold">Graphic footage</span>
                <span className="text-xs opacity-80">May show death or injury. Select to reveal.</span>
              </button>
            ) : playable ? (
              <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${video.title}`} className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/0">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-black shadow-lg"><Play className="h-5 w-5 translate-x-0.5" /></span>
              </button>
            ) : null}
          </>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <Tone tone={status.tone} className="self-start">{status.label}</Tone>
        <h3 className="mt-2 text-[14px] font-semibold leading-snug">{video.title}</h3>
        <div className="mt-1 text-xs text-muted-foreground">{[video.publisher, video.date, place?.name].filter(Boolean).join(" · ")}</div>
        {video.shows ? <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{video.shows}</p> : null}
        {video.verified_by ? <p className="mt-2 text-xs text-muted-foreground">Confirmed by {video.verified_by}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <Out href={video.url}>Open the source</Out>
          {video.license ? <Tag>{video.license}</Tag> : null}
        </div>
      </div>
    </article>
  );
}

function DocCard({ doc, onSelect, index }) {
  const first = (doc.passages || [])[0];
  const confirmed = (doc.passages || []).filter((p) => p.check === "found").length;
  const Icon = doc.origin === "contributed" ? Upload : FileText;
  return (
    <motion.button
      type="button"
      onClick={() => onSelect({ type: "source", id: doc.id })}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(index, 8) * 0.03 }}
      className="panel flex flex-col p-4 text-left transition-shadow hover:shadow-[0_4px_16px_rgba(60,64,67,0.12)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Icon className="h-3.5 w-3.5" aria-hidden="true" /> {KIND[doc.kind] || "Source"}</span>
        {confirmed ? <Tone tone="established" dot={false}><Check className="h-3 w-3" aria-hidden="true" /> {confirmed} confirmed</Tone> : <Tag>Unchecked</Tag>}
      </div>
      <h3 className="mt-2 line-clamp-2 text-[14px] font-semibold leading-snug">{doc.title}</h3>
      <div className="mt-1 truncate text-xs text-muted-foreground">{[doc.date, sourceFrom(doc)].filter(Boolean).join(" · ")}</div>
      {first ? <p className="mt-3 line-clamp-3 border-l-2 border-primary/40 pl-3 text-[13px] leading-relaxed text-muted-foreground">“{first.text}”</p> : null}
    </motion.button>
  );
}

const TABS = [
  { id: "all", label: "Everything", icon: Images },
  { id: "photos", label: "Photos", icon: ImageIcon },
  { id: "footage", label: "Footage", icon: Film },
  { id: "documents", label: "Documents", icon: FileText },
];

// The material itself: photographs, footage and documents, each with where it came from.
export default function Evidence({ topic, onSelect }) {
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState(null);
  const images = topic.images || [];
  const videos = topic.videos || [];
  const sources = topic.sources || [];
  const count = { all: images.length + videos.length + sources.length, photos: images.length, footage: videos.length, documents: sources.length };
  const show = (id) => tab === "all" || tab === id;
  const linked = open?.source ? byId(sources, open.source) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle icon={Images} title="Evidence">
        Photographs, footage and documents gathered for this topic, each with its origin and credit, ready to cite in a report or a video.
      </PageTitle>
      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {TABS.map((item) => (
          <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`pill ${tab === item.id ? "pill-on" : ""}`}>
            <item.icon className="h-4 w-4" aria-hidden="true" /> {item.label} <span className="opacity-70">{count[item.id]}</span>
          </button>
        ))}
      </div>

      {show("photos") && images.length ? (
        <section className="mt-8">
          <h3 className="eyebrow mb-1">Photos ({images.length})</h3>
          <p className="mb-3 text-[13px] text-muted-foreground">A photograph shows what was in front of the camera, not when, where or why. Each one links to the page it was found on: read the caption there, and check who owns it before reusing one marked “Rights reserved”.</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {images.map((image, index) => <Photo key={image.id} image={image} onOpen={setOpen} index={index} />)}
          </div>
        </section>
      ) : null}

      {show("footage") && videos.length ? (
        <section className="mt-8">
          <h3 className="eyebrow mb-1">Footage ({videos.length})</h3>
          <p className="mb-3 text-[13px] text-muted-foreground">A video shows what was in front of the camera, not who was responsible or why. Check where and when each clip was filmed before relying on it.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => <Clip key={video.id} video={video} place={byId(topic.places, video.place)} />)}
          </div>
        </section>
      ) : null}

      {show("documents") && sources.length ? (
        <section className="mt-8">
          <h3 className="eyebrow mb-3">Documents ({sources.length})</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((doc, index) => <DocCard key={doc.id} doc={doc} onSelect={onSelect} index={index} />)}
          </div>
        </section>
      ) : null}

      {!count[tab] ? (
        <div className="mt-8"><Empty icon={Images} title="Nothing here yet">If you have a photo, a clip or a document that belongs here, add it from the Contribute tab.</Empty></div>
      ) : null}

      <AnimatePresence>
        {open ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={open.title}>
            <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96 }} onClick={(event) => event.stopPropagation()} className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-card">
              <div className="flex items-start justify-between gap-3 border-b border-border p-4">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold leading-snug">{open.title}</h3>
                  <div className="mt-0.5 text-xs text-muted-foreground">{[imageFrom(open), open.credit, open.date, open.license].filter((part, i, all) => part && all.indexOf(part) === i).join(" · ")}</div>
                </div>
                <button type="button" onClick={() => setOpen(null)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label="Close"><X className="h-5 w-5" /></button>
              </div>
              <div className="min-h-0 flex-1 overflow-auto bg-muted"><img src={open.file} alt={open.title} referrerPolicy="no-referrer" className="mx-auto max-h-[62vh] w-auto object-contain" /></div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border p-4">
                {open.description ? <p className="w-full text-[13px] leading-relaxed text-muted-foreground">{open.description}</p> : null}
                <Out href={open.url}>Where it comes from</Out>
                <Out href={open.file}>Full-size file</Out>
                {linked ? <button type="button" className="text-[13px] font-medium text-primary hover:underline" onClick={() => { setOpen(null); onSelect({ type: "source", id: linked.id }); }}>See the source it belongs to</button> : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
