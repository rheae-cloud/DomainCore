/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Minus, Activity, BarChart3, Clock } from 'lucide-react';
import { SearchStats } from '../types';

interface DiscoveryStatsProps {
  stats: SearchStats;
}

export const DiscoveryStats: React.FC<DiscoveryStatsProps> = ({ stats }) => {
  const getTrendIcon = () => {
    switch (stats.trend_direction) {
      case 'up': return <TrendingUp className="w-4 h-4 text-emerald-500" />;
      case 'down': return <TrendingDown className="w-4 h-4 text-red-500" />;
      default: return <Minus className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
      <StatCard 
        label="Available Hand-Reg" 
        value={stats.total_available} 
        icon={<Activity className="w-4 h-4 text-blue-500" />}
        subtext={`${stats.daily_change > 0 ? '+' : ''}${stats.daily_change} today`}
      />
      <StatCard 
        label="Afternic Premium" 
        value={stats.total_premium} 
        icon={<BarChart3 className="w-4 h-4 text-amber-500" />}
        subtext="Market Liquid"
      />
      <StatCard 
        label="Popularity Score" 
        value={`${stats.popularity_score}/100`} 
        icon={getTrendIcon()}
        subtext={stats.trend_direction === 'up' ? 'Rising demand' : 'Stable'}
      />
      <StatCard 
        label="Weekly Delta" 
        value={`${stats.weekly_change > 0 ? '+' : ''}${stats.weekly_change}`} 
        icon={<Clock className="w-4 h-4 text-slate-400" />}
        subtext="7-day movement"
      />
      <StatCard 
        label="Registry Status" 
        value="Optimized" 
        icon={<div className="w-2 h-2 rounded-full bg-emerald-500" />}
        subtext="Local cache live"
      />
      <StatCard 
        label="Acquisition SLA" 
        value="< 1s" 
        icon={<div className="w-2 h-2 rounded-full bg-blue-500" />}
        subtext="Discovery speed"
      />
    </div>
  );
};

function StatCard({ label, value, icon, subtext }: { label: string; value: string | number; icon: React.ReactNode; subtext: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div className="text-xl font-bold text-slate-900 dark:text-white">{value}</div>
      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-medium">{subtext}</div>
    </motion.div>
  );
}
