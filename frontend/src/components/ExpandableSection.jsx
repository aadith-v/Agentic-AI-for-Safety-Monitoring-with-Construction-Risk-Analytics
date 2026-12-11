import { useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Clean progressive-disclosure container for secondary technical details.
 */
export default function ExpandableSection({ title, subtitle, badge, defaultOpen = false, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`expandable-card ${isOpen ? "is-open" : ""}`}>
      <button
        type="button"
        className="expandable-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div className="expandable-trigger-left">
          <span className="expandable-title">{title}</span>
          {subtitle && <span className="expandable-subtitle">{subtitle}</span>}
        </div>
        <div className="expandable-trigger-right">
          {badge && <span className="expandable-badge">{badge}</span>}
          <ChevronDown size={16} className="expandable-chevron" />
        </div>
      </button>
      {isOpen && <div className="expandable-body">{children}</div>}
    </div>
  );
}
