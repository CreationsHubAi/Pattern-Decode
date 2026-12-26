import { base44 } from "@/api/base44Client";
import { SAMPLE_TOPIC } from "@/lib/sampleTopic";

const rows = (found) => (Array.isArray(found) ? found : found?.items || []);

// What a card on the home page needs, without the full topic.
const CARD_FIELDS = ["id", "slug", "title", "question", "where_it_stands", "counts", "status", "revision", "updated_date", "created_date", "started_by_name"];

export async function listTopics(limit = 60) {
  const found = await base44.entities.Topic.filter({ status: "ready" }, { sort: "-updated_date", limit, fields: CARD_FIELDS });
  return rows(found);
}

export async function loadTopic(slug) {
  if (slug === "example") return SAMPLE_TOPIC;
  const found = rows(await base44.entities.Topic.filter({ slug }, { limit: 1 }));
  if (!found.length) throw new Error("That topic could not be found.");
  return found[0];
}

async function call(name, body) {
  try {
    const response = await base44.functions.invoke(name, body);
    if (response.data?.error) throw new Error(response.data.error);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.error || error?.message || "Something went wrong.");
  }
}

export const investigateStep = (body) => call("investigate", body);
export const contribute = (body) => call("contribute", body);
export const buildVideoPack = (topicId) => call("videoPack", { topic_id: topicId });

export async function uploadFile(file) {
  const { file_url } = await base44.integrations.Core.UploadFile({ file });
  return file_url;
}

export async function listReports(topicId) {
  if (topicId === "example") return [];
  return rows(await base44.entities.Report.filter({ topic_id: topicId, status: "published" }, { sort: "-updated_date", limit: 50 }));
}

export async function myDrafts(topicId, userId) {
  if (topicId === "example" || !userId) return [];
  return rows(await base44.entities.Report.filter({ topic_id: topicId, status: "draft", created_by_id: userId }, { sort: "-updated_date", limit: 20 }));
}

export const loadReport = (id) => base44.entities.Report.get(id);
export const createReport = (data) => base44.entities.Report.create(data);
export const saveReport = (id, data) => base44.entities.Report.update(id, data);
export const deleteReport = (id) => base44.entities.Report.delete(id);
