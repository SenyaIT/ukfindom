'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function ExpandableText({ text, className = '' }: { text: string; className?: string }) {
  const id = useId();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    const element = paragraph.current;
    if (!element || expanded) return;
    const measure = () => setClipped(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className={`min-w-0 ${className}`}>
      <p id={id} ref={paragraph} className={`m-0 whitespace-normal [overflow-wrap:anywhere] ${expanded ? '' : 'line-clamp-2'}`}>{text}</p>
      {(clipped || expanded) && (
        <button type="button" aria-controls={id} aria-expanded={expanded} onClick={() => setExpanded(value => !value)}
          className="mt-1 inline-flex max-w-full items-center gap-1 text-left text-xs font-medium text-slate-600 hover:text-slate-950 hover:underline">
          {expanded ? <><ChevronUp size={14} className="shrink-0"/>Свернуть</> : <><ChevronDown size={14} className="shrink-0"/>Показать полностью</>}
        </button>
      )}
    </div>
  );
}
