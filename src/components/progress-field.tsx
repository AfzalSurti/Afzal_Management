"use client"; // the number changes while the slider moves

import { useId, useState } from "react";

export function ProgressField({ start }: { start: number }) {
  const id = useId();
  const [value, setValue] = useState(start);
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm font-medium">
        Progress of the work
        <output htmlFor={id} className="tabular-nums">
          {value === 100 ? "100%, finished" : `${value}%`}
        </output>
      </label>
      <input
        id={id}
        type="range"
        name="progress"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
        className="mt-2 h-8 w-full accent-accent"
      />
    </div>
  );
}
