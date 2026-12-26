import React, { useState } from "react";
import { EyeOff, ExternalLink, Play } from "lucide-react";
import GradeBadge from "./GradeBadge";
import { FOOTAGE } from "@/lib/caseModel";

function Clip({ video, place }) {
  const [revealed, setRevealed] = useState(!video.graphic);
  const [playing, setPlaying] = useState(false);
  const status = FOOTAGE[video.verification] || FOOTAGE.unverified;
  const playable = Boolean(video.embed || video.file);

  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className="relative aspect-video bg-primary text-white">
        {playing && video.embed ? (
          <iframe
            src={video.embed}
            title={video.title}
            className="h-full w-full"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : playing && video.file ? (
          <video src={video.file} controls autoPlay className="h-full w-full bg-black" />
        ) : (
          <>
            {video.thumb ? (
              <img
                src={video.thumb}
                alt=""
                loading="lazy"
                className={`h-full w-full object-cover transition-[filter] ${revealed ? "" : "blur-2xl brightness-50"}`}
              />
            ) : null}
            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center"
              >
                <EyeOff className="h-6 w-6" aria-hidden="true" />
                <span className="font-bold">Graphic footage</span>
                <span className="text-[13.5px] leading-snug text-white/85">
                  May show death or injury. Select to reveal.
                </span>
              </button>
            ) : playable ? (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label={`Play ${video.title}`}
                className="absolute inset-0 flex items-center justify-center bg-primary/30 transition-colors hover:bg-primary/10"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sticker text-sticker-foreground">
                  <Play className="h-5 w-5 translate-x-0.5" aria-hidden="true" />
                </span>
              </button>
            ) : null}
          </>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <GradeBadge grade={status.grade} label={status.label} className="self-start" />
        <h3 className="mt-2.5 font-bold leading-snug">{video.title}</h3>
        <div className="mt-0.5 text-[13.5px] text-muted-foreground">
          {[video.publisher, video.date, place?.name].filter(Boolean).join(" · ")}
        </div>
        {video.shows ? <p className="mt-2 text-[14.5px] text-muted-foreground">{video.shows}</p> : null}
        {video.verified_by ? (
          <p className="mt-2 text-[13.5px] text-muted-foreground">Confirmed by {video.verified_by}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-link underline underline-offset-2"
          >
            Open the source <ExternalLink className="h-3 w-3" />
          </a>
          {video.license ? <span className="text-[13px] text-muted-foreground">{video.license}</span> : null}
        </div>
      </div>
    </article>
  );
}

// Video evidence. Each clip says how far its origin has been confirmed, and graphic footage stays
// covered until the reader chooses to see it.
export default function Footage({ record }) {
  const videos = record.videos || [];
  const places = record.places || [];

  if (!videos.length) {
    return (
      <p className="panel max-w-2xl p-5 text-muted-foreground">
        No footage was found for this case. Video is searched for when a case involves filmed events,
        or when you choose the War &amp; human rights or Media &amp; propaganda field.
      </p>
    );
  }

  return (
    <div>
      <p className="max-w-[75ch] text-muted-foreground">
        A video shows what was in front of the camera, not who was responsible or why. Check where
        and when each clip was filmed before relying on it.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {videos.map((video) => (
          <Clip key={video.id} video={video} place={places.find((place) => place.id === video.place)} />
        ))}
      </div>
    </div>
  );
}
