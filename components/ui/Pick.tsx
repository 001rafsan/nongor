"use client";
import { useId, type ReactNode } from "react";
/** One choice out of a few, as a row of buttons. */
export function Pick<V extends string>({ label, value, set, options }: { label: string; value: V; set: (v: V) => void; options: [V, ReactNode][] }) { const n = useId(); return <div className="pick" role="radiogroup" aria-label={label}>{options.map(([v, text]) => <label key={v}><input type="radio" name={n} checked={v === value} onChange={() => set(v)} />{text}</label>)}</div>; }
