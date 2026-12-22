import React from 'react';
import { Trophy, Medal } from 'lucide-react';
import Badge from './Badge';

const LeaderboardTable = ({ entries = [], mode = 'platform', currentUserId = null, currentParticipantId = null }) => {
  if (!entries || entries.length === 0) {
    return (
      <div className="text-center py-10 text-sm text-slate-400 glass rounded-xl border border-dashed border-slate-800">
        No leaderboard records yet.
      </div>
    );
  }

  const getRankDisplay = (rank) => {
    if (rank === 1) return <span className="inline-flex items-center gap-1 text-amber-400 font-extrabold"><Trophy size={16} /> #1</span>;
    if (rank === 2) return <span className="inline-flex items-center gap-1 text-slate-200 font-bold"><Medal size={16} /> #2</span>;
    if (rank === 3) return <span className="inline-flex items-center gap-1 text-amber-600 font-bold"><Medal size={16} /> #3</span>;
    return <span className="text-slate-400 font-semibold">#{rank}</span>;
  };

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800 glass">
      <table className="min-w-full divide-y divide-slate-800">
        <thead className="bg-slate-900/70">
          <tr>
            <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Rank</th>
            <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Participant</th>
            <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Score</th>
            <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Accuracy</th>
            <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
              {mode === 'live' ? 'Avg / Total Time' : 'Avg Completion'}
            </th>
            {mode === 'platform' && (
              <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Attempts</th>
            )}
            {mode === 'live' && (
              <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80">
          {entries.map((entry) => {
            const isCurrent =
              (currentParticipantId && entry.participantId === currentParticipantId) ||
              (currentUserId && entry.userId && String(entry.userId) === String(currentUserId));

            return (
              <tr
                key={entry.participantId || entry.userId || entry.rank}
                className={`transition-colors ${
                  isCurrent ? 'bg-indigo-500/15' : 'hover:bg-slate-800/30'
                }`}
              >
                <td className="px-5 py-3.5 whitespace-nowrap text-sm">{getRankDisplay(entry.rank)}</td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-semibold text-slate-100">
                      {entry.displayName || entry.name}
                    </span>
                    {isCurrent && <Badge variant="primary">You</Badge>}
                  </div>
                  {entry.institution && (
                    <p className="text-xs text-slate-400">{entry.institution}</p>
                  )}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap text-sm font-bold text-indigo-300">
                  {mode === 'live' ? `${entry.score} pts` : `${entry.totalScore} pts (${entry.averagePercentage}%)`}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap text-sm text-emerald-400 font-semibold">
                  {entry.accuracy}%
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap text-sm text-slate-300 font-mono">
                  {mode === 'live'
                    ? `${((entry.totalResponseTimeMs || 0) / 1000).toFixed(1)}s`
                    : `${entry.avgTimeSeconds || 0}s`}
                </td>
                {mode === 'platform' && (
                  <td className="px-5 py-3.5 whitespace-nowrap text-sm text-slate-300">
                    {entry.totalAttempts}
                  </td>
                )}
                {mode === 'live' && (
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <Badge variant={entry.isConnected ? 'success' : 'secondary'}>
                      {entry.isConnected ? 'Online' : 'Offline'}
                    </Badge>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default LeaderboardTable;
