import React from "react";
import Exhibit from "./Exhibit";

// Two documents on one fact, quoted side by side, with what differs and the most ordinary way
// both could be true.
export default function Compare({ record }) {
  const docs = record.documents || [];
  const items = record.contradictions || [];
  const byId = (id) => docs.find((doc) => doc.id === id);

  if (!items.length) {
    return (
      <p className="panel max-w-2xl p-5 text-muted-foreground">
        No two documents found for this case contradict each other on a fact. The sources are listed
        below; add a document of your own to a new search to compare it against them.
      </p>
    );
  }

  return (
    <div className="grid gap-5">
      {items.map((item) => (
        <article key={item.id} className="panel p-4 sm:p-6">
          <h2 className="text-xl font-bold tracking-tight">{item.title}</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <Exhibit doc={byId(item.a?.doc)} quote={item.a?.quote} check={item.a?.check} />
            <Exhibit doc={byId(item.b?.doc)} quote={item.b?.quote} check={item.b?.check} />
          </div>
          <dl className="mt-5 grid gap-4 border-t border-border pt-4 md:grid-cols-2">
            {item.conflict ? (
              <div>
                <dt className="label-xs text-muted-foreground">What differs</dt>
                <dd className="mt-1">{item.conflict}</dd>
              </div>
            ) : null}
            {item.ordinary_explanation ? (
              <div>
                <dt className="label-xs text-muted-foreground">The ordinary explanation</dt>
                <dd className="mt-1">{item.ordinary_explanation}</dd>
              </div>
            ) : null}
          </dl>
        </article>
      ))}
    </div>
  );
}
