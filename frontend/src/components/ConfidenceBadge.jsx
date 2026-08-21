import React from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ConfidenceBadge = ({ score, level }) => {
  const percentage = Math.round((score || 0) * 100);
  
  let colorStyles = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
  let Icon = ShieldCheck;

  if (level === 'High' || percentage >= 75) {
    colorStyles = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    Icon = CheckCircle2;
  } else if (level === 'Moderate' || percentage >= 50) {
    colorStyles = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    Icon = ShieldCheck;
  } else if (level === 'Insufficient Evidence' || percentage < 30) {
    colorStyles = 'bg-red-500/10 text-red-400 border-red-500/30';
    Icon = AlertCircle;
  }

  return (
    <div 
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${colorStyles}`}
      title="AI-generated confidence estimate based on document coverage and semantic support. Not a scientifically validated probability."
    >
      <Icon className="h-3.5 w-3.5" />
      <span>AI Evidence Confidence: {percentage}%</span>
      {level && <span className="opacity-75 text-[10px]">({level})</span>}
    </div>
  );
};
