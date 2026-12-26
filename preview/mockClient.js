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
    invoke: async () => {
      await wait(1800);
      const { id: _id, query: _query, lens: _lens, ...investigation } = SAMPLE_CASE;
      return { data: { investigation } };
    },
  },
};
