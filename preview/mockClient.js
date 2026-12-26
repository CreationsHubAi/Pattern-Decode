import { SAMPLE_CASE } from "@/lib/sampleCase";

// Stands in for the Base44 client in the preview: every search returns the sample case.
const saved = [];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const base44 = {
  entities: {
    Investigation: {
      filter: async () => [...saved].reverse(),
      get: async (id) => {
        const found = saved.find((record) => record.id === id);
        if (!found) throw new Error("Not found");
        return found;
      },
      create: async (data) => {
        const record = { ...data, id: `preview-${saved.length + 1}`, created_date: new Date().toISOString() };
        saved.push(record);
        return record;
      },
      update: async (id, patch) => Object.assign(saved.find((record) => record.id === id), patch),
    },
  },
  functions: {
    invoke: async (_name, body) => {
      await wait(1800);
      if (body?.parent) return { data: { investigation: followUpSample(body.query) } };
      const { id: _id, query: _query, lens: _lens, ...investigation } = SAMPLE_CASE;
      return { data: { investigation } };
    },
  },
};

// What a follow-up search returns in the preview: one new source and two new claims, so the
// way results are added to a case can be seen. Sample data, not a live result.
function followUpSample(query) {
  return {
    question: `What do the documents say about: ${query}?`,
    finding: `Sample result for “${query}”: one new source was found and two claims were added.`,
    summary: "",
    case_against: "This is sample data shown in the preview only.",
    open_questions: [`Which original records mention ${query}?`],
    documents: [
      {
        id: "d1",
        title: `Sample source on ${query}`,
        author: "Preview data",
        date: "",
        kind: "reference",
        origin: "upload",
        url: "",
        status: "ok",
        passages: [{ text: `This sample passage stands in for a quoted source about ${query}.`, locator: "", check: "found" }],
      },
    ],
    claims: [
      { id: "c1", text: `Sample claim about ${query}, backed by one source.`, grade: "debated", grade_note: "Only one source supports it.", reason: "One source says so.", supports: ["d1"], disputes: [], would_settle: "A second independent source." },
      { id: "c2", text: `Sample guess about ${query} that no document supports.`, grade: "speculation", grade_note: "", reason: "No document found says this.", supports: [], disputes: [], would_settle: "Any dated record." },
    ],
    contradictions: [],
    entities: [],
    links: [],
    places: [],
    routes: [],
    videos: [],
  };
}
