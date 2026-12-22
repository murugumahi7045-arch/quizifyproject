import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'indigo' }) => {
  const accentClasses = {
    indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    violet: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    sky: 'bg-sky-500/15 text-sky-400 border-sky-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25'
  };

  return (
    <div className="glass rounded-2xl p-5 shadow-lg hover:border-indigo-500/30 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-100 mt-1.5 tracking-tight">
            {value}
          </p>
          {subtitle && <p className="text-xs text-slate-400 mt-1.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl border ${accentClasses[accent] || accentClasses.indigo}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
