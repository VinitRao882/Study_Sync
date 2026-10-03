import React from 'react';

export default function Heatmap() {
  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <i className="fa-solid fa-fire text-amber-500"></i> Golden Hour Heatmap
        </h3>
        <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
          2/2 Overlap
        </span>
      </div>
      <p className="text-[11px] text-slate-400 mb-3">Mutual free slots for you & partner. Glowing = Perfect.</p>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto">
        <div className="heatmap-grid text-center">
          <div className="text-[10px] text-slate-500 font-mono py-1">Time</div>
          <div className="text-[10px] text-slate-400 font-bold py-1">M</div>
          <div className="text-[10px] text-slate-400 font-bold py-1">T</div>
          <div className="text-[10px] text-slate-400 font-bold py-1">W</div>
          <div className="text-[10px] text-slate-400 font-bold py-1">T</div>
          <div className="text-[10px] text-slate-400 font-bold py-1">F</div>

          {/* 6:00 PM */}
          <div className="text-[10px] text-slate-500 py-1.5 text-right font-mono pr-1">6 PM</div>
          <div className="heatmap-cell overlap-partial">1/2</div>
          <div className="heatmap-cell overlap-perfect" title="Golden Hour: Both Free!">2/2</div>
          <div className="heatmap-cell overlap-partial">1/2</div>
          <div className="heatmap-cell overlap-none">0/2</div>
          <div className="heatmap-cell overlap-partial">1/2</div>

          {/* 7:00 PM */}
          <div className="text-[10px] text-slate-500 py-1.5 text-right font-mono pr-1">7 PM</div>
          <div className="heatmap-cell overlap-none">0/2</div>
          <div className="heatmap-cell overlap-perfect" title="Golden Hour: Both Free!">2/2</div>
          <div className="heatmap-cell overlap-none">0/2</div>
          <div className="heatmap-cell overlap-perfect" title="Golden Hour: Both Free!">2/2</div>
          <div className="heatmap-cell overlap-none">0/2</div>

          {/* 8:00 PM */}
          <div className="text-[10px] text-slate-500 py-1.5 text-right font-mono pr-1">8 PM</div>
          <div className="heatmap-cell overlap-partial">1/2</div>
          <div className="heatmap-cell overlap-partial">1/2</div>
          <div className="heatmap-cell overlap-perfect" title="Golden Hour: Both Free!">2/2</div>
          <div className="heatmap-cell overlap-none">0/2</div>
          <div className="heatmap-cell overlap-partial">1/2</div>
        </div>
      </div>
    </div>
  );
}
