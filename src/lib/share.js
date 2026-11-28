import { base44 } from "@/api/base44Client";

// A share id is 22 random base64url characters (128 bits): not derived from the record id and
// not guessable, so a reading is only reachable by someone its owner gave the link to.
export function newShareId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function shareUrl(shareId) {
  return `${window.location.origin}/r/${shareId}`;
}

// New readings are public by default.
export function shareFields() {
  return { share_id: newShareId(), is_public: true };
}

export function isShared(reading) {
  return Boolean(reading?.share_id) && reading?.is_public === true;
}

// Owner actions. Returns the fields that changed so the caller can merge them into its state.
export async function publishReading(reading) {
  const patch = { is_public: true, ...(reading.share_id ? {} : { share_id: newShareId() }) };
  await base44.entities.Reading.update(reading.id, patch);
  return patch;
}

export async function unpublishReading(reading) {
  const patch = { is_public: false };
  await base44.entities.Reading.update(reading.id, patch);
  return patch;
}

export async function fetchSharedReading(shareId) {
  const response = await base44.functions.invoke("getSharedReading", { share_id: shareId });
  return response?.data?.reading || null;
}

// Share pages stay out of search engines. Call from an effect; returns the cleanup.
export function addNoIndex() {
  const meta = document.createElement("meta");
  meta.name = "robots";
  meta.content = "noindex, nofollow";
  document.head.appendChild(meta);
  return () => meta.remove();
}
