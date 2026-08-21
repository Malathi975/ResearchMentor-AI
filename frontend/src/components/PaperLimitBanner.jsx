import React from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PaperLimitBanner = ({ currentCount, maxLimit = 5, onAddNewClick }) => {
  const isAtLimit = currentCount >= maxLimit;

  return (
    <div className={`p-4 rounded-2xl border transition-all ${
      isAtLimit 
        ? 'bg-amber-950/20 border-amber-500/30 text-amber-200' 
        : 'bg-slate-900/60 border-slate-800 text-slate-300'
    }`}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl ${
            isAtLimit ? 'bg-amber-500/10 text-amber-400' : 'bg-indigo-500/10 text-indigo-400'
          }`}>
            {isAtLimit ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-white">
                Workspace Capacity: <span className={isAtLimit ? 'text-amber-400' : 'text-emerald-400'}>{currentCount} / {maxLimit} Papers</span>
              </h4>
              {isAtLimit && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                  Maximum Reached
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAtLimit
                ? 'To maintain high evidence density and eliminate hallucinations, each workspace supports up to 5 papers. Create a new workspace or remove a paper to upload more.'
                : `You can add ${maxLimit - currentCount} more research papers to this active workspace.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          {isAtLimit ? (
            <Link
              to="/workspaces"
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              Manage Workspaces
            </Link>
          ) : onAddNewClick ? (
            <button
              onClick={onAddNewClick}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Upload PDF</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
