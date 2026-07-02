/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { Gavel, ShoppingCart, Tag, Globe, Clock, ShieldCheck, Star } from "lucide-react";
import { DomainResult } from "../types";
import React from "react";

interface DomainCardProps {
  result: DomainResult;
  onShortlist?: (domain: DomainResult) => void;
  isShortlisted?: boolean;
  viewMode?: 'grid' | 'list';
  onAction?: (domain: DomainResult) => void;
}

export const DomainCard: React.FC<DomainCardProps> = ({ result, onShortlist, isShortlisted, viewMode = 'list', onAction }) => {
  const isPremium = result.type === 'marketplace';
  const pricing = result.pricing;

  const getIcon = () => {
    switch (pricing.transaction_type) {
      case 'auction': return <Gavel className="w-5 h-5 text-amber-500" />;
      case 'buy_it_now': return <ShoppingCart className="w-5 h-5 text-blue-500" />;
      case 'make_an_offer': return <Tag className="w-5 h-5 text-emerald-500" />;
      default: return <Globe className="w-5 h-5 text-slate-400" />;
    }
  };

  const getButtonText = () => {
    switch (pricing.transaction_type) {
      case 'buy_it_now': return 'Buy Now';
      case 'auction': return 'Place Bid';
      case 'make_an_offer': return 'Make Offer';
      default: return 'Register';
    }
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden group transition-colors"
      >
        {isPremium && (
          <div className="absolute top-0 left-0">
            <div className="bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-br-lg border-b border-r border-amber-200 dark:border-amber-800/80">
              {result.badge_label || "Premium"}
            </div>
          </div>
        )}

        {/* Column 1: Name & Status */}
        <div className="flex-1 min-w-[200px] mt-2 md:mt-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {result.domain_name}
            </h3>
            {!isPremium && result.badge_label && (
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                {result.badge_label}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            {isPremium ? 'Afternic Premium Marketplace' : 'Registry Direct Registration'}
          </p>
        </div>

        {/* Column 2: Channel details with Icon */}
        <div className="flex items-center gap-3 min-w-[140px]">
          <div className="bg-slate-50 dark:bg-slate-800 p-2 rounded-lg flex-shrink-0 transition-colors">
            {getIcon()}
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Channel</p>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 capitalize">
              {pricing.transaction_type.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        {/* Column 3: Timing/Meta (if auction) */}
        <div className="flex-1 min-w-[160px]">
          {pricing.transaction_type === 'auction' ? (
            <div className="text-xs space-y-1">
              <p className="text-amber-700 dark:text-amber-500 font-medium flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Ends: {pricing.auction_ends_at ? new Date(pricing.auction_ends_at).toLocaleDateString() : 'TBD'}</span>
              </p>
              {pricing.anti_sniping_enabled && (
                <p className="text-slate-400 dark:text-slate-500 text-[10px] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-amber-500" />
                  <span>Anti-sniping active</span>
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Registry Secured
              </span>
            </div>
          )}
        </div>

        {/* Column 4: Pricing */}
        <div className="min-w-[120px] text-left md:text-right">
          <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Current Cost</p>
          <div className="flex items-baseline gap-1 md:justify-end">
            <span className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
              ${pricing.current_price_usd.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-tight">
              USD
            </span>
          </div>
        </div>

        {/* Column 5: Action Buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {onShortlist && (
            <button 
              onClick={() => onShortlist(result)}
              className={`p-3 rounded-lg transition-colors border ${
                isShortlisted 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
              title={isShortlisted ? "Remove from shortlist" : "Add to shortlist"}
            >
              <Star className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`} />
            </button>
          )}

          <button 
            onClick={() => onAction && onAction(result)}
            className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-1.5 min-w-[110px] ${
              isPremium 
                ? 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white' 
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-100 dark:shadow-none'
            }`}
          >
            {getButtonText()}
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group flex flex-col justify-between h-full transition-colors"
    >
      <div>
        <div className="absolute top-3 right-3 flex gap-2 z-10">
          {onShortlist && (
            <button 
              onClick={() => onShortlist(result)}
              className={`p-2 rounded-lg transition-colors ${
                isShortlisted 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Star className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {isPremium && (
          <div className="absolute top-0 left-0">
            <div className="bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-br-lg border-b border-r border-amber-200 dark:border-amber-800/80">
              {result.badge_label}
            </div>
          </div>
        )}

        <div className="flex items-start justify-between mb-4 mt-2">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {result.domain_name}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
              {isPremium ? 'Afternic Premium' : 'Direct Registration'}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 p-2 rounded-lg transition-colors">
            {getIcon()}
          </div>
        </div>
      </div>

      <div className="space-y-4 mt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900 dark:text-white">
            ${pricing.current_price_usd.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium uppercase tracking-tight">
            USD
          </span>
        </div>

        {pricing.transaction_type === 'auction' && (
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-500 text-sm font-medium">
              <Clock className="w-4 h-4" />
              <span>Ends: {pricing.auction_ends_at ? new Date(pricing.auction_ends_at).toLocaleDateString() : 'TBD'}</span>
            </div>
            {pricing.anti_sniping_enabled && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500/85 text-[11px] leading-tight">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Anti-sniping active: 5-min extensions apply.</span>
              </div>
            )}
          </div>
        )}

        <button 
          onClick={() => onAction && onAction(result)}
          className={`w-full py-2.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
            isPremium 
              ? 'bg-slate-900 dark:bg-slate-850 text-white hover:bg-slate-800 dark:hover:bg-slate-750' 
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {getButtonText()}
        </button>
      </div>
    </motion.div>
  );
};
