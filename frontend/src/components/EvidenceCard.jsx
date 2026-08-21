import React from 'react';
import { Bookmark, FileText } from 'lucide-react';

export const EvidenceCard = ({ page, section, quote, paperTitle, score }) => {
  return (
    <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition space-y-2">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-indigo-400 font-medium">
          <Bookmark className="h-3.5 w-3.5" />
          <span>Page {page}</span>
          {section && <span className="text-slate-500">• Section: {section}</span>}
        </div>
        {score && (
          <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
            Relevance: {Math.round(score * 100)}%
          </span>
        )}
      </div>

      {paperTitle && (
        <div className="flex items-center gap-1 text-[11px] text-slate-400">
          <FileText className="h-3 w-3 text-slate-500" />
          <span className="truncate">{paperTitle}</span>
        </div>
      )}

      <blockquote className="text-xs text-slate-300 italic border-l-2 border-indigo-500/50 pl-2.5 py-0.5 leading-relaxed bg-slate-950/40 rounded-r">
        "{quote}"
      </blockquote>
    </div>
  );
};
