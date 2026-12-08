import { useEffect, useState } from "react";

// Shows its children only after the page has painted what's above it (the
// main Research card), so a phone draws the important card first and the
// side panels a moment later. `wait` staggers several of these.
export function Later({ children, wait = 0, fallback = null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer;
    let idle;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        if ("requestIdleCallback" in window) idle = requestIdleCallback(() => setReady(true), { timeout: 400 });
        else setReady(true);
      }, wait);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (idle && "cancelIdleCallback" in window) cancelIdleCallback(idle);
    };
  }, [wait]);
  return ready ? children : fallback;
}
