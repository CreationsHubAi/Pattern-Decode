import React, { useMemo } from "react";
import { numbersFound } from "@/lib/engine/analyze";

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-left text-[12.5px]">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="label-xs border-b border-border/60 py-2 pr-4 font-normal text-muted-foreground/60">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/30">
              {row.map((cell, j) => (
                <td key={j} className={`py-2 pr-4 align-top ${j === 0 ? "text-foreground/85" : "font-mono text-muted-foreground"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Every value the engine can compute from the verified facts. Browsing only: nothing here is
// tested, so nothing here gets a verdict.
export default function NumbersFound({ facts, ciphers }) {
  const usable = useMemo(() => (facts || []).filter((f) => f.status === "verified"), [facts]);
  const found = useMemo(() => numbersFound(usable, ciphers), [usable, ciphers]);
  const label = new Map(usable.map((f) => [f.id, f.label]));

  return (
    <div className="space-y-10">
      <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
        No numbers were named, so nothing was tested and nothing has a verdict. These are the values
        the engine computes from the verified facts. Pick numbers from here and re-run to test them.
      </p>

      {found.names.length ? (
        <div>
          <h3 className="label-xs text-primary/75">Names through each cipher</h3>
          <div className="mt-3">
            <Table
              head={["Name", ...found.names[0].values.map((v) => v.cipher), "Initials"]}
              rows={found.names.map((n) => [n.text, ...n.values.map((v) => v.value), n.initials.join("-")])}
            />
          </div>
        </div>
      ) : null}

      {found.dates.length ? (
        <div>
          <h3 className="label-xs text-primary/75">Dates as numbers</h3>
          <div className="mt-3">
            <Table
              head={["Fact", "Date", ...found.dates[0].values.map((v) => v.method)]}
              rows={found.dates.map((d) => [label.get(d.fact), `${d.date} (${d.weekday})`, ...d.values.map((v) => v.value)])}
            />
          </div>
        </div>
      ) : null}

      {found.spans.length ? (
        <div>
          <h3 className="label-xs text-primary/75">Exact spans between dates</h3>
          <p className="mt-1 text-[11.5px] text-muted-foreground/60">
            Years and months appear only when they are exact to the day.
          </p>
          <div className="mt-3">
            <Table
              head={["From", "To", "Years", "Months", "Weeks", "Days"]}
              rows={found.spans.map((s) => [label.get(s.from), label.get(s.to), s.years ?? "", s.months ?? "", s.weeks ?? "", s.days])}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
