export const MEDIA_TYPES = {
  image: { label: "Images" },
  video: { label: "Video" },
  audio: { label: "Audio" },
  text: { label: "Text" },
  other: { label: "Other" },
};

export const MEDIA_ORDER = ["image", "video", "audio", "text", "other"];

export function mediaLabel(key) {
  return (MEDIA_TYPES[key] || MEDIA_TYPES.other).label;
}

function inferMedia(node) {
  const url = String(node?.source_url || "").toLowerCase();
  if (/youtube|youtu\.be|vimeo|tiktok|dailymotion/.test(url)) return "video";
  if (/spotify|soundcloud|bandcamp|podcast/.test(url)) return "audio";
  if (/instagram|pinterest|flickr|imgur|\.(jpg|jpeg|png|gif|webp|svg)/.test(url)) return "image";
  if (node?.visual_features) return "image";
  if (url) return "text";
  return "other";
}

export function nodeMedia(node) {
  const value = String(node?.media || "").toLowerCase();
  return MEDIA_TYPES[value] ? value : inferMedia(node);
}

export function mediaCounts(nodes) {
  const tally = {};
  (nodes || []).forEach((node) => {
    const key = nodeMedia(node);
    tally[key] = (tally[key] || 0) + 1;
  });
  return tally;
}