"use client";

import type { Surgery } from "./searchTypes";

interface SearchProcedureFilterProps {
  selected: string[];
  category: string;
  surgeries: Surgery[];
  onChange: (selected: string[]) => void;
}

export default function SearchProcedureFilter({ selected, category, surgeries, onChange }: SearchProcedureFilterProps) {
  const filtered = category ? surgeries.filter((surgery) => surgery.category === category) : surgeries;
  const bodyPartOrder = [
    "Hair & Scalp",
    "Face & Neck",
    "Dental",
    "Breast & Chest",
    "Body & Contour",
    "General & Internal",
  ];
  const grouped = new Map<string, Surgery[]>();
  for (const surgery of filtered) {
    const bodyPart = surgery.bodyPart.trim() || "Uncategorized";
    grouped.set(bodyPart, [...(grouped.get(bodyPart) ?? []), surgery]);
  }
  const normalizeBodyPart = (value: string) => value.trim().toLowerCase();
  const groups = [...grouped.keys()].sort((a, b) => {
    const aOrder = bodyPartOrder.findIndex((item) => normalizeBodyPart(item) === normalizeBodyPart(a));
    const bOrder = bodyPartOrder.findIndex((item) => normalizeBodyPart(item) === normalizeBodyPart(b));
    if (aOrder === -1 && bOrder === -1) return a.localeCompare(b);
    if (aOrder === -1) return 1;
    if (bOrder === -1) return -1;
    return aOrder - bOrder;
  });
  const toggle = (name: string) => onChange(selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name]);

  return (
    <div className="space-y-4">
      {filtered.length === 0 ? (
        <p className="px-2 py-1 text-sm text-muted-foreground">
          No procedures are currently offered by clinics in this category.
        </p>
      ) : (
        <div className={`grid items-start gap-x-4 gap-y-5 ${groups.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {groups.map((group) => (
            <section key={group} className="min-w-0">
              <h4 className="mb-2 border-b border-border pb-1.5 text-sm font-semibold tracking-wide text-primary">
                {group}
              </h4>
              <div className="space-y-1">
                {[...(grouped.get(group) ?? [])]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((surgery) => (
                    <label key={surgery.name} className="flex min-w-0 cursor-pointer items-start gap-2 rounded-md px-1.5 py-1.5 text-sm leading-5 text-foreground transition-colors hover:bg-accent">
                      <input
                        type="checkbox"
                        checked={selected.includes(surgery.name)}
                        onChange={() => toggle(surgery.name)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
                      />
                      <span className="min-w-0 break-words">{surgery.name}</span>
                    </label>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
