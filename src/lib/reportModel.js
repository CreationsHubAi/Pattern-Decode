import { STANDING, hostOf, sourceFrom } from "@/lib/standing";

// A report is a list of blocks. Evidence blocks carry a copy of the item and its sources, so a
// published report still reads the same after the topic has moved on.

const ref = (doc) => ({ id: doc.id, title: doc.title, author: doc.author || "", date: doc.date || "", from: sourceFrom(doc), url: doc.url || doc.file || "" });
const uid = () => Math.random().toString(36).slice(2, 10);
const sourcesOf = (topic, ids) => (ids || []).map((id) => (topic.sources || []).find((d) => d.id === id)).filter(Boolean).map(ref);

export const block = {
  heading: (text = "") => ({ id: uid(), type: "heading", text }),
  text: (text = "") => ({ id: uid(), type: "text", text }),
  claim: (topic, claim) => ({
    id: uid(), type: "claim", text: claim.text, standing: claim.standing, note: claim.note,
    sources: sourcesOf(topic, [...(claim.supports || []), ...(claim.disputes || [])]),
  }),
  quote: (doc, passage) => ({ id: uid(), type: "quote", text: passage.text, confirmed: passage.check === "found", sources: [ref(doc)] }),
  image: (image) => ({ id: uid(), type: "image", file: image.file, title: image.title, credit: [image.credit, image.date, image.license].filter(Boolean).join(" · "), url: image.url }),
  video: (video) => ({ id: uid(), type: "video", title: video.title, url: video.url, embed: video.embed || "", thumb: video.thumb || "", credit: [video.publisher, video.date].filter(Boolean).join(" · ") }),
};

// A first draft laid out from the topic, so nobody starts from a blank page.
export function outline(topic) {
  const group = (standing) => (topic.claims || []).filter((c) => c.standing === standing).map((c) => block.claim(topic, c));
  const section = (title, items) => (items.length ? [block.heading(title), ...items] : []);
  return [
    block.text(topic.where_it_stands || topic.summary || ""),
    ...section("What is on the record", group("established")),
    ...section("Where the sources disagree", group("conflicted")),
    ...section("What the record contradicts", group("rejected")),
    ...section("Still open", group("lead")),
    ...(topic.other_side ? [block.heading("The other side"), block.text(topic.other_side)] : []),
    ...((topic.open_questions || []).length ? [block.heading("Questions still unanswered"), block.text(topic.open_questions.map((q) => `• ${q}`).join("\n"))] : []),
  ];
}

// Sources numbered in the order they first appear, for the [1] marks and the list at the end.
export function citations(blocks) {
  const list = [];
  const number = new Map();
  for (const item of blocks || []) {
    for (const source of item.sources || []) {
      const key = source.url || source.title;
      if (!number.has(key)) {
        number.set(key, list.length + 1);
        list.push(source);
      }
    }
  }
  return { list, numberOf: (source) => number.get(source.url || source.title) };
}

function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

// Every photo and clip in the topic with its credit, licence and source, for a video editor.
export function downloadMediaList(topic) {
  const rows = [
    ["id", "type", "title", "credit", "date", "licence", "file", "source page"],
    ...(topic.images || []).map((i) => [i.id, "photo", i.title, i.credit, i.date, i.license, i.file, i.url]),
    ...(topic.videos || []).map((v) => [v.id, "footage", v.title, v.publisher, v.date, v.license, v.file || v.embed, v.url]),
    ...(topic.sources || []).map((d) => [d.id, "document", d.title, d.author || hostOf(d.url), d.date, "", d.file || "", d.url]),
  ];
  download(`${topic.slug}-media.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\n"), "text/csv");
}

export function downloadVideoPack(topic, pack) {
  const title = (id) => (topic.sources || []).find((d) => d.id === id)?.title || id;
  const media = (id) => [...(topic.images || []), ...(topic.videos || [])].find((m) => m.id === id);
  const lines = [
    `# ${pack.working_title}`, "", `Topic: ${topic.title}`, "", "## Hook", "", pack.hook, "", "## Script outline", "",
    ...pack.sections.flatMap((section, i) => [
      `### ${i + 1}. ${section.title}`, "", section.narration, "",
      ...(section.sources.length ? [`Sources: ${section.sources.map(title).join("; ")}`, ""] : []),
    ]),
    "## Shot list", "",
    ...pack.shots.flatMap((shot, i) => [
      `${i + 1}. **${shot.visual}**`,
      ...(shot.media && media(shot.media) ? [`   - Media: ${media(shot.media).title} (${media(shot.media).file || media(shot.media).url})`] : []),
      ...(shot.on_screen_text ? [`   - On screen: ${shot.on_screen_text}`] : []),
      `   - Narration: ${shot.narration}`,
      ...(shot.source ? [`   - Source: ${title(shot.source)}`] : []),
      "",
    ]),
    "## Where each claim stands", "",
    ...(topic.claims || []).map((c) => `- [${STANDING[c.standing].label}] ${c.text}`),
    "",
  ];
  download(`${topic.slug}-video-pack.md`, lines.join("\n"), "text/markdown");
}
