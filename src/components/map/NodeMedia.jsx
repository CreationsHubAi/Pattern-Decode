import React from "react";
import { ExternalLink } from "lucide-react";
import NodeImage from "@/components/media/NodeImage";
import { mediaLabel, nodeMedia } from "@/lib/mediaTypes";

export default function NodeMedia({ node }) {
  const media = nodeMedia(node);
  const openable = ["video", "audio"].includes(media) && node.source_url;

  if (!node.image_url && !openable) return null;

  return (
    <figure className="mt-4 overflow-hidden rounded-sm border border-border/60 bg-background/60">
      <NodeImage node={node} className="max-h-64 w-full bg-background/80 object-contain" />
      <figcaption className="flex items-center justify-between gap-3 border-t border-border/50 px-3 py-2">
        <span className="label-xs text-muted-foreground/60">
          {mediaLabel(media)}
          {node.image_origin === "source" ? " · from source page" : ""}
        </span>
        {openable ? (
          <a
            href={node.source_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 label-xs text-primary/80 transition-colors hover:text-primary"
          >
            Open {media === "audio" ? "audio" : "video"}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : node.source_url ? (
          <a
            href={node.source_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 label-xs text-muted-foreground/60 transition-colors hover:text-foreground"
          >
            Source
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </figcaption>
    </figure>
  );
}