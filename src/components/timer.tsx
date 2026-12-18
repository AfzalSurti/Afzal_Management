"use client"; // a running clock needs the browser

import { useEffect, useState } from "react";

// Shows how long ago `since` was: 0:42:07
export function Timer({ since }: { since: number }) {
  const [now, setNow] = useState<number>();

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);

  if (now === undefined) return <span className="tabular-nums">0:00:00</span>;
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="tabular-nums">
      {Math.floor(seconds / 3600)}:{two(Math.floor(seconds / 60) % 60)}:
      {two(seconds % 60)}
    </span>
  );
}
