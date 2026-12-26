import { base44 } from "@/api/base44Client";

// A share id is 22 random base64url characters (128 bits): not derived from the record id and
// not guessable, so a case is only reachable by someone its owner gave the link to.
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

export function isShared(record) {
  return Boolean(record?.share_id) && record?.is_public === true;
}

// Owner actions. Each returns the fields that changed so the caller can merge them into state.
// A case stays private until its owner publishes it.
export async function publishCase(record) {
  const patch = { is_public: true, ...(record.share_id ? {} : { share_id: newShareId() }) };
  await base44.entities.Investigation.update(record.id, patch);
  return patch;
}

export async function unpublishCase(record) {
  const patch = { is_public: false };
  await base44.entities.Investigation.update(record.id, patch);
  return patch;
}

export async function fetchSharedCase(shareId) {
  const response = await base44.functions.invoke("getSharedInvestigation", { share_id: shareId });
  return response?.data?.investigation || null;
}

// Share pages stay out of search engines. Call from an effect; returns the cleanup.
export function addNoIndex() {
  const meta = document.createElement("meta");
  meta.name = "robots";
  meta.content = "noindex, nofollow";
  document.head.appendChild(meta);
  return () => meta.remove();
}
