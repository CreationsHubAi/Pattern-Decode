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

// One round of digging deeper into a finished topic: plan the lines of inquiry that have not been
// covered, search each one, check the new pages, then add what they show. `report` is told how
// far it has got. Returns the grown topic and what was added.
export async function digDeeper(topicId, report = (_progress) => {}) {
  const step = (body) => call("deepen", { topic_id: topicId, ...body });
  report({ stage: "plan" });
  const { angles } = await step({ step: "plan" });
  const lines = angles.map((title) => ({ title, found: null }));
  report({ stage: "gather", lines });
  const halves = await Promise.allSettled([1, 2].map(async (part) => {
    const out = await step({ step: "gather", part });
    for (const line of out.lines) lines[line.index] = { title: line.title, found: line.found };
    report({ stage: "gather", lines: [...lines] });
  }));
  if (halves.every((half) => half.status === "rejected")) throw new Error("The searches did not return anything this time. Try again in a moment.");
  report({ stage: "check", lines: lines.map((line) => ({ ...line, found: line.found || 0 })) });
  let page = 0;
  for (;;) {
    const out = await step({ step: "check", page });
    report({ stage: "check", checked: out });
    if (out.done) break;
    page = out.next;
  }
  report({ stage: "weigh" });
  const weighed = await step({ step: "weigh" });
  report({ stage: "sum", added: weighed.added });
  const summed = await step({ step: "sum" }).catch(() => weighed);
  return { topic: summed.topic || weighed.topic, added: weighed.added };
}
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
