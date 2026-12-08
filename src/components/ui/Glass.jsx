import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { soft } from "@/lib/motion";

// A glass panel. `delay` staggers panels in as a page opens.
export function Glass({ as = "section", className, children, delay = 0, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag
      className={cn("glass", className)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...soft, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function PanelHead({ title, aside, children }) {
  return (
    <div className="panel-head">
      <h2>{title}</h2>
      {children}
      {aside ? <span className="panel-aside">{aside}</span> : null}
    </div>
  );
}
