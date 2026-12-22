import React from 'react';
import { Clock } from 'lucide-react';
import { formatDurationSeconds } from '../utils/formatters';

const TimerBadge = ({ seconds, label = 'Time Left', isUrgent = false }) => {
  const urgent = isUrgent || (seconds > 0 && seconds <= 10);

  return (
    <div
      className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl border text-sm font-bold transition-colors ${
        urgent
          ? 'bg-red-500/15 border-red-500/40 text-red-400 animate-pulse'
          : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
      }`}
    >
      <Clock size={16} />
      <span className="text-xs uppercase tracking-wider font-semibold opacity-80">{label}:</span>
      <span className="font-mono text-base">{formatDurationSeconds(seconds)}</span>
    </div>
  );
};

export default TimerBadge;
