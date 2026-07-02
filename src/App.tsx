/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SearchInput } from './components/SearchInput';
import { DomainCard } from './components/DomainCard';
import { DiscoveryStats } from './components/DiscoveryStats';
import { SortDropdown } from './components/SortDropdown';
import { SearchResponse, DomainResult, ShortlistItem, SortOption, UserAccount } from './types';
import { 
  Globe2, Sparkles, TrendingUp, ShieldCheck, 
  ShoppingCart, Gavel, Tag, Star, X, 
  ChevronRight, Users, Zap, MessageSquare,
  LayoutGrid, List, Sun, Moon,
  User, CreditCard, Check, AlertCircle, Loader2, RefreshCw
} from 'lucide-react';

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState<SortOption>('relevance');

  // User Accounts States
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [activeAccount, setActiveAccount] = useState<UserAccount | null>(null);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);

  // Checkout / Transaction States
  const [checkoutDomain, setCheckoutDomain] = useState<DomainResult | null>(null);
  const [checkoutYears, setCheckoutYears] = useState<number>(1);
  const [checkoutBidAmount, setCheckoutBidAmount] = useState<string>('');
  const [checkoutOfferAmount, setCheckoutOfferAmount] = useState<string>('');
  const [checkoutStatus, setCheckoutStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [checkoutMessage, setCheckoutMessage] = useState<string>('');

  // Fetch accounts on load
  const fetchAccounts = async (preserveActiveId?: string) => {
    try {
      setIsAccountsLoading(true);
      const res = await fetch('/api/accounts');
      if (res.ok) {
        const result = await res.json();
        setAccounts(result.data);
        if (result.data && result.data.length > 0) {
          const targetId = preserveActiveId || activeAccount?.id;
          setActiveAccount(prev => {
            if (targetId) {
              const updated = result.data.find((a: any) => a.id === targetId);
              return updated || result.data[0];
            }
            return result.data[0];
          });
        }
      }
    } catch (err) {
      console.error("Error fetching accounts:", err);
    } finally {
      setIsAccountsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleSwitchAccount = (accountId: string) => {
    const selected = accounts.find(a => a.id === accountId);
    if (selected) {
      setActiveAccount(selected);
    }
  };

  // Open checkout modal
  const handleAction = (domain: DomainResult) => {
    setCheckoutDomain(domain);
    setCheckoutYears(1);
    
    // Suggest bid
    if (domain.pricing.transaction_type === 'auction') {
      const highest = domain.pricing.current_highest_bid_usd || domain.pricing.current_price_usd;
      setCheckoutBidAmount(String(highest + 50));
    } else if (domain.pricing.transaction_type === 'make_an_offer') {
      setCheckoutOfferAmount(String(domain.pricing.minimum_offer_usd || Math.floor(domain.pricing.current_price_usd * 0.8) || 1500));
    } else {
      setCheckoutOfferAmount('');
    }
    setCheckoutStatus('idle');
    setCheckoutMessage('');
  };

  // Submit transaction
  const handleConfirmTransaction = async () => {
    if (!checkoutDomain || !activeAccount) return;
    setCheckoutStatus('processing');
    setCheckoutMessage('');

    let endpoint = '';
    let bodyPayload: any = {
      domain_name: checkoutDomain.domain_name,
      email: activeAccount.email
    };

    if (checkoutDomain.pricing.transaction_type === 'auction') {
      endpoint = '/api/domains/bid';
      bodyPayload.bid_usd = parseFloat(checkoutBidAmount);
      if (isNaN(bodyPayload.bid_usd) || bodyPayload.bid_usd <= 0) {
        setCheckoutStatus('error');
        setCheckoutMessage('Please enter a valid positive bid amount.');
        return;
      }
      if (bodyPayload.bid_usd < (checkoutDomain.pricing.current_highest_bid_usd || checkoutDomain.pricing.current_price_usd)) {
        setCheckoutStatus('error');
        setCheckoutMessage(`Bid must be at least $${(checkoutDomain.pricing.current_highest_bid_usd || checkoutDomain.pricing.current_price_usd).toLocaleString()}`);
        return;
      }
    } else if (checkoutDomain.pricing.transaction_type === 'make_an_offer') {
      endpoint = '/api/domains/offer';
      bodyPayload.offer_usd = parseFloat(checkoutOfferAmount);
      if (isNaN(bodyPayload.offer_usd) || bodyPayload.offer_usd <= 0) {
        setCheckoutStatus('error');
        setCheckoutMessage('Please enter a valid positive offer amount.');
        return;
      }
    } else {
      // standard_registration or buy_it_now
      endpoint = '/api/domains/register';
      bodyPayload.years = checkoutYears;
      bodyPayload.payment_method = 'Registry Balance Deducted';
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setCheckoutStatus('success');
        setCheckoutMessage(result.message || 'Transaction completed successfully!');
        // Refresh accounts list to reflect balance & history change
        await fetchAccounts(activeAccount.id);
      } else {
        setCheckoutStatus('error');
        setCheckoutMessage(result.error || 'The transaction failed. Please check your balance and try again.');
      }
    } catch (err) {
      console.error(err);
      setCheckoutStatus('error');
      setCheckoutMessage('Could not establish connection to registry servers.');
    }
  };

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {}
    return 'light';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);
  const [shortlist, setShortlist] = useState<ShortlistItem[]>(() => {
    try {
      const saved = localStorage.getItem('domain-shortlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isShortlistOpen, setIsShortlistOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('domain-shortlist', JSON.stringify(shortlist));
  }, [shortlist]);

  const handleSearch = async (query: string) => {
    setIsLoading(true);
    setError(null);
    setSortBy('relevance');
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      if (!response.ok) throw new Error('Discovery engine timeout');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError('Could not connect to Discovery Engine. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleShortlist = (domain: DomainResult) => {
    const exists = shortlist.find(s => s.domain_name === domain.domain_name);
    if (exists) {
      setShortlist(shortlist.filter(s => s.domain_name !== domain.domain_name));
    } else {
      setShortlist([
        ...shortlist,
        {
          id: `sl-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          domain_name: domain.domain_name,
          type: domain.type,
          votes: 1,
          added_at: new Date().toISOString()
        }
      ]);
      setIsShortlistOpen(true);
    }
  };

  const sortedResults = useMemo(() => {
    if (!data?.results) return [];
    const resultsCopy = [...data.results];
    switch (sortBy) {
      case 'price-asc':
        return resultsCopy.sort((a, b) => a.pricing.current_price_usd - b.pricing.current_price_usd);
      case 'price-desc':
        return resultsCopy.sort((a, b) => b.pricing.current_price_usd - a.pricing.current_price_usd);
      case 'length-asc':
        return resultsCopy.sort((a, b) => a.domain_name.length - b.domain_name.length);
      case 'length-desc':
        return resultsCopy.sort((a, b) => b.domain_name.length - a.domain_name.length);
      case 'relevance':
      default:
        return resultsCopy;
    }
  }, [data?.results, sortBy]);


  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-100 selection:text-blue-900 dark:selection:bg-blue-950 dark:selection:text-blue-200 transition-colors duration-200">
      {/* Platform Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 backdrop-blur-md transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200 dark:shadow-none">
              <Globe2 className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 uppercase leading-none">
                Domain<span className="text-blue-600 dark:text-blue-500">Core</span>
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">Discovery Platform</span>
            </div>
          </div>
          
          {/* Header Actions Container */}
          <div className="flex items-center gap-4">
            <nav className="hidden lg:flex items-center gap-8 text-sm font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Marketplace</a>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Discovery</a>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Intelligence</a>
            </nav>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden lg:block" />

            <div className="flex items-center gap-2">
              {/* Theme Toggle Button */}
              <button
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95"
                title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                {theme === 'light' ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5 text-amber-400 fill-amber-400" />
                )}
              </button>

              {/* Shortlist Button (Always accessible) */}
              <button 
                onClick={() => setIsShortlistOpen(true)}
                className="relative p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95"
                title="View Shortlist"
              >
                <Star className="w-5 h-5" />
                {shortlist.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] w-4.5 h-4.5 flex items-center justify-center rounded-full font-black animate-pulse">
                    {shortlist.length}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setIsAccountOpen(true)}
                className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 pr-4 rounded-full hover:border-blue-300 dark:hover:border-blue-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all active:scale-95 text-left"
              >
                <div className="relative">
                  <img 
                    src={activeAccount?.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80"} 
                    alt={activeAccount?.name || "Account"} 
                    className="w-8 h-8 rounded-full object-cover border border-blue-500/80"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 leading-tight">
                    {activeAccount?.name || "Sign In"}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none">
                    ${activeAccount ? activeAccount.balance_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Discovery Interface */}
        <section className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-8"
          >
            <Zap className="w-3.5 h-3.5 text-blue-400 fill-current" />
            Sub-1s Search Optimization Active
          </motion.div>
          <h1 className="text-5xl md:text-8xl font-black text-slate-900 dark:text-slate-100 tracking-tighter mb-8 leading-[0.9]">
            The Future of <br/> <span className="text-blue-600 dark:text-blue-500">Digital Identity.</span>
          </h1>
          <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10 font-medium">
            Unified discovery of hand-registrations and Afternic premium assets. 
            Powered by real-time registry intelligence.
          </p>
          <SearchInput onSearch={handleSearch} isLoading={isLoading} />
        </section>

        {/* Results Workspace */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-red-50 text-red-700 p-4 rounded-xl text-center mb-8 border border-red-100 font-bold uppercase text-xs tracking-wider"
            >
              {error}
            </motion.div>
          )}

          {data && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <DiscoveryStats stats={data.stats} />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-8 transition-colors">
                <div>
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Discovery for "{data.search_query}"
                  </h2>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-slate-500 dark:text-slate-400 text-sm font-medium flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-blue-500" />
                      {data.results.length} Managed Assets Found
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 text-sm font-medium flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      Registry Verified
                    </span>
                  </div>
                </div>

                {/* Sort & View Switcher Controls */}
                <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
                  <SortDropdown currentSort={sortBy} onSortChange={setSortBy} />
                  
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg transition-colors">
                    <button
                      onClick={() => setViewMode('list')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                        viewMode === 'list'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      List View
                    </button>
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                        viewMode === 'grid'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      Grid View
                    </button>
                  </div>
                </div>
              </div>

              <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
                {sortedResults.map((result, idx) => (
                  <DomainCard 
                    key={`domain-${result.domain_name}-${idx}`} 
                    result={result} 
                    onShortlist={toggleShortlist}
                    isShortlisted={shortlist.some(s => s.domain_name === result.domain_name)}
                    viewMode={viewMode}
                    onAction={handleAction}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {!data && !isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-20 opacity-80">
              <FeatureCard icon={<Zap className="w-5 h-5"/>} title="Fast Lookup" text="Optimized local data architecture for <1s results." />
              <FeatureCard icon={<Users className="w-5 h-5"/>} title="Collaborate" text="Vote and rank names with your naming committee." />
              <FeatureCard icon={<ShoppingCart className="w-5 h-5"/>} title="Liquidate" text="Direct Afternic integration for premium acquisition." />
              <FeatureCard icon={<MessageSquare className="w-5 h-5"/>} title="Brokerage" text="Direct-to-owner offer management system." />
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Shortlist Sidebar Drawer */}
      <AnimatePresence>
        {isShortlistOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsShortlistOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col transition-colors duration-200"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase">Shortlist</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase mt-1">Voting & Collaboration</p>
                </div>
                <button 
                  onClick={() => setIsShortlistOpen(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500 dark:text-slate-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {shortlist.length === 0 ? (
                  <div className="text-center py-20">
                    <Star className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
                    <p className="text-slate-400 dark:text-slate-500 font-medium">Your naming list is empty.</p>
                  </div>
                ) : (
                  shortlist.map((item) => (
                    <div key={item.id} className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 group relative transition-colors">
                      <button 
                        onClick={() => setShortlist(shortlist.filter(s => s.id !== item.id))}
                        className="absolute top-2 right-2 p-1 text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-slate-900 dark:text-white">{item.domain_name}</span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          item.type === 'marketplace' 
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' 
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                        }`}>
                          {item.type}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-1">
                          <button className="text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 uppercase tracking-tighter">
                            <Users className="w-3 h-3" />
                            Rankings
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <button 
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:border-emerald-500 dark:hover:border-emerald-500 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors"
                            onClick={() => {
                              setShortlist(shortlist.map(s => s.id === item.id ? { ...s, votes: s.votes + 1 } : s));
                            }}
                          >
                            <TrendingUp className="w-4 h-4" />
                          </button>
                          <span className="font-black text-slate-900 dark:text-white w-4 text-center">{item.votes}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 transition-colors">
                <button className="w-full bg-slate-900 dark:bg-blue-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-blue-500 transition-all shadow-lg active:scale-[0.98]">
                  Export Shortlist
                  <ChevronRight className="w-4 h-4" />
                </button>
                <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 mt-4 font-bold uppercase tracking-widest">
                  Account registration required for permanent links
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Account Sidebar Drawer */}
      <AnimatePresence>
        {isAccountOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAccountOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col transition-colors duration-200"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase">Registry Profiles</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase mt-1">Multi-Account Test Sandbox</p>
                </div>
                <button 
                  onClick={() => setIsAccountOpen(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500 dark:text-slate-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Profiles Switcher Horizontal Scroll */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-3">
                  Select Active Buyer Account (5 Test Profiles)
                </span>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                  {accounts.map((acc) => {
                    const isSelected = acc.id === activeAccount?.id;
                    return (
                      <button
                        key={acc.id}
                        onClick={() => handleSwitchAccount(acc.id)}
                        className={`flex-shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all relative ${
                          isSelected 
                            ? 'bg-blue-600/5 dark:bg-blue-500/10 border-blue-600 dark:border-blue-500 shadow-sm' 
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <img 
                          src={acc.avatar} 
                          alt={acc.name} 
                          className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700" 
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex flex-col pr-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap leading-tight">
                            {acc.name}
                          </span>
                          <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 leading-none">
                            {acc.role}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile Details */}
              {activeAccount && (
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Card with Active Balance */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 p-6 text-white shadow-xl">
                    <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
                    
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <img 
                          src={activeAccount.avatar} 
                          alt={activeAccount.name} 
                          className="w-12 h-12 rounded-full object-cover border-2 border-white/20"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h3 className="font-bold text-base leading-tight">{activeAccount.name}</h3>
                          <p className="text-xs text-blue-300 font-semibold mt-0.5">{activeAccount.role}</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded bg-white/10 text-[9px] font-black tracking-widest uppercase text-white/80">
                        Active Profile
                      </span>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/10">
                      <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest">Available Sandbox Balance</p>
                      <h4 className="text-3xl font-black tracking-tight mt-1">
                        ${activeAccount.balance_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h4>
                      <p className="text-[9px] text-white/30 font-medium mt-1">Email for Postman check: {activeAccount.email}</p>
                    </div>
                  </div>

                  {/* Profile History Sections */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
                      Transaction & Bid History
                    </h4>

                    {/* Registered Domains section */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Registered Domains</span>
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded font-black">
                          {activeAccount.registered_domains?.length || 0}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {!activeAccount.registered_domains || activeAccount.registered_domains.length === 0 ? (
                          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                            No domains registered yet.
                          </p>
                        ) : (
                          activeAccount.registered_domains.map((reg, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 text-xs">
                              <div className="flex flex-col">
                                <span className="font-black text-slate-900 dark:text-slate-100">{reg.domain_name}</span>
                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5">
                                  {new Date(reg.registered_at).toLocaleDateString()} &middot; {reg.years} {reg.years === 1 ? 'yr' : 'yrs'}
                                </span>
                              </div>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                ${reg.total_paid_usd.toFixed(2)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Auction Bids Section */}
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Active Bids</span>
                        <span className="text-[10px] bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded font-black">
                          {activeAccount.active_bids?.length || 0}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {!activeAccount.active_bids || activeAccount.active_bids.length === 0 ? (
                          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                            No active bids placed.
                          </p>
                        ) : (
                          activeAccount.active_bids.map((bid, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 text-xs">
                              <div className="flex flex-col">
                                <span className="font-black text-slate-900 dark:text-slate-100">{bid.domain_name}</span>
                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5">
                                  {new Date(bid.placed_at).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                                <Gavel className="w-3.5 h-3.5" />
                                <span>${bid.bid_usd.toLocaleString()}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Submitted Offers Section */}
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Direct Offers</span>
                        <span className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded font-black">
                          {activeAccount.pending_offers?.length || 0}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {!activeAccount.pending_offers || activeAccount.pending_offers.length === 0 ? (
                          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                            No active offers submitted.
                          </p>
                        ) : (
                          activeAccount.pending_offers.map((off, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 text-xs">
                              <div className="flex flex-col">
                                <span className="font-black text-slate-900 dark:text-slate-100">{off.domain_name}</span>
                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5">
                                  {new Date(off.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold">
                                <Tag className="w-3.5 h-3.5" />
                                <span>${off.offer_usd.toLocaleString()}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Premium Checkout & Acquisition Modal */}
      <AnimatePresence>
        {checkoutDomain && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (checkoutStatus !== 'processing') setCheckoutDomain(null);
              }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-left flex flex-col transition-all"
              >
                {/* Header */}
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-black tracking-widest uppercase px-2.5 py-1 rounded-full">
                      {checkoutDomain.type === 'marketplace' ? 'Premium Buyout' : 'Domain Registration'}
                    </span>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white mt-2 leading-none">
                      {checkoutDomain.pricing.transaction_type === 'auction' ? 'Acquisition Auction' :
                       checkoutDomain.pricing.transaction_type === 'make_an_offer' ? 'Submit Direct Offer' :
                       'Domain Checkout'}
                    </h2>
                  </div>
                  {checkoutStatus !== 'processing' && (
                    <button 
                      onClick={() => setCheckoutDomain(null)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {/* Form / Success Views */}
                {checkoutStatus === 'success' ? (
                  <div className="p-8 text-center space-y-4">
                    <div className="inline-flex items-center justify-center p-4 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full w-20 h-20">
                      <Check className="w-10 h-10" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Acquisition Secured!</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase mt-1">Confirmed by Domain Registry</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl text-sm border border-slate-100 dark:border-slate-800 font-mono text-center max-w-md mx-auto">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-1">Assigned Domain Asset</span>
                      <span className="text-lg font-black text-slate-800 dark:text-slate-100">{checkoutDomain.domain_name}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
                      {checkoutMessage}
                    </p>
                    <div className="pt-4">
                      <button 
                        onClick={() => setCheckoutDomain(null)}
                        className="px-8 py-3 bg-slate-900 dark:bg-blue-600 text-white font-bold rounded-xl hover:bg-slate-800 dark:hover:bg-blue-500 transition-all shadow-md"
                      >
                        Return to Discovery
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="p-6 space-y-6">
                      {/* Domain Summary Bar */}
                      <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <Globe2 className="w-8 h-8 text-blue-500" />
                          <div className="flex flex-col">
                            <span className="text-base font-black text-slate-900 dark:text-slate-100 leading-tight">
                              {checkoutDomain.domain_name}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">
                              {checkoutDomain.type === 'marketplace' ? `${checkoutDomain.pricing.marketplace_name} Listing` : 'Standard TLD registry'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest leading-none block">
                            {checkoutDomain.pricing.transaction_type === 'auction' ? 'Current Bid' : 'Base Price'}
                          </span>
                          <span className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5 block">
                            ${checkoutDomain.pricing.current_price_usd.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Config Inputs Based on Transaction Type */}
                      {checkoutDomain.pricing.transaction_type === 'auction' ? (
                        <div className="space-y-2">
                          <label className="text-[11px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest">
                            Your Bid Amount (USD)
                          </label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg text-slate-400">$</span>
                            <input 
                              type="number"
                              disabled={checkoutStatus === 'processing'}
                              value={checkoutBidAmount}
                              onChange={(e) => setCheckoutBidAmount(e.target.value)}
                              className="w-full pl-8 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-lg font-black focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                              placeholder="0"
                            />
                          </div>
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            <span>Min Bid Threshold: ${(checkoutDomain.pricing.current_highest_bid_usd || checkoutDomain.pricing.current_price_usd).toLocaleString()}</span>
                            <span>Gas fees: $0.00 (Registry Escrowed)</span>
                          </div>
                        </div>
                      ) : checkoutDomain.pricing.transaction_type === 'make_an_offer' ? (
                        <div className="space-y-2">
                          <label className="text-[11px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest">
                            Your Offer Amount (USD)
                          </label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg text-slate-400">$</span>
                            <input 
                              type="number"
                              disabled={checkoutStatus === 'processing'}
                              value={checkoutOfferAmount}
                              onChange={(e) => setCheckoutOfferAmount(e.target.value)}
                              className="w-full pl-8 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-lg font-black focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                              placeholder="0"
                            />
                          </div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            Minimum owner consideration: ${(checkoutDomain.pricing.minimum_offer_usd || 1000).toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        /* Standard registration or Buy it now */
                        <div className="space-y-3">
                          <label className="text-[11px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest block">
                            Registration Duration (Years)
                          </label>
                          <div className="grid grid-cols-4 gap-2">
                            {[1, 2, 5, 10].map((y) => (
                              <button
                                key={y}
                                type="button"
                                disabled={checkoutStatus === 'processing'}
                                onClick={() => setCheckoutYears(y)}
                                className={`py-3.5 rounded-xl font-bold border transition-all text-sm ${
                                  checkoutYears === y 
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-100 dark:shadow-none' 
                                    : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {y} {y === 1 ? 'Year' : 'Years'}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Error Banner */}
                      {checkoutStatus === 'error' && (
                        <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-100 dark:border-rose-900/40 text-xs">
                          <AlertCircle className="w-5 h-5 flex-shrink-0" />
                          <div className="font-bold">
                            <span className="block uppercase tracking-wider text-[10px] mb-0.5">Acquisition Warning</span>
                            {checkoutMessage}
                          </div>
                        </div>
                      )}

                      {/* Profile Balance Snapshot */}
                      {activeAccount && (
                        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200/50 dark:border-slate-800 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <img 
                              src={activeAccount.avatar} 
                              alt="" 
                              className="w-6 h-6 rounded-full object-cover" 
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-700 dark:text-slate-300">Funding Account</span>
                              <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider leading-none mt-0.5">{activeAccount.name}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 text-[10px] font-black uppercase tracking-wider leading-none">Your Balance</span>
                            <span className={`block font-black text-sm mt-0.5 ${
                              activeAccount.balance_usd < (
                                checkoutDomain.pricing.transaction_type === 'auction' ? parseFloat(checkoutBidAmount || '0') :
                                checkoutDomain.pricing.transaction_type === 'make_an_offer' ? parseFloat(checkoutOfferAmount || '0') :
                                (checkoutDomain.pricing.current_price_usd * checkoutYears)
                              ) ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
                            }`}>
                              ${activeAccount.balance_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-wider leading-none">Total Payment</span>
                        <span className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                          ${(
                            checkoutDomain.pricing.transaction_type === 'auction' ? parseFloat(checkoutBidAmount || '0') :
                            checkoutDomain.pricing.transaction_type === 'make_an_offer' ? parseFloat(checkoutOfferAmount || '0') :
                            (checkoutDomain.pricing.current_price_usd * checkoutYears)
                          ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      
                      <button
                        disabled={checkoutStatus === 'processing'}
                        onClick={handleConfirmTransaction}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-100 dark:shadow-none transition-all active:scale-[0.98] disabled:opacity-50"
                      >
                        {checkoutStatus === 'processing' ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing Escrow...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-5 h-5" />
                            {checkoutDomain.pricing.transaction_type === 'auction' ? 'Place Escrow Bid' :
                             checkoutDomain.pricing.transaction_type === 'make_an_offer' ? 'Send Written Offer' :
                             'Instant Checkout'}
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <footer className="bg-slate-900 dark:bg-slate-950 text-slate-400 py-20 mt-20 border-t border-slate-800/50 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 border-b border-slate-800 pb-20 mb-12">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <Globe2 className="w-6 h-6 text-blue-500" />
                <span className="text-xl font-black tracking-tight text-white uppercase">
                  Domain<span className="text-blue-600">Core</span>
                </span>
              </div>
              <p className="max-w-sm text-sm leading-relaxed">
                The next-generation domain discovery engine. Redefining naming 
                architecture through local data optimization and blended aftermarket intelligence.
              </p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-6 uppercase text-xs tracking-[0.2em]">Platform</h4>
              <ul className="space-y-4 text-sm font-medium">
                <li><a href="#" className="hover:text-blue-500 transition-colors">Marketplace</a></li>
                <li><a href="#" className="hover:text-blue-500 transition-colors">Brokerage SLA</a></li>
                <li><a href="#" className="hover:text-blue-500 transition-colors">Registry Data</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-6 uppercase text-xs tracking-[0.2em]">Company</h4>
              <ul className="space-y-4 text-sm font-medium">
                <li><a href="#" className="hover:text-blue-500 transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-blue-500 transition-colors">API Docs</a></li>
                <li><a href="#" className="hover:text-blue-500 transition-colors">Intelligence</a></li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold uppercase tracking-widest opacity-50">
            <span>&copy; 2026 DomainCore Acquisition Corp.</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, text }: { icon: React.ReactNode, title: string, text: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
      <div className="bg-slate-50 dark:bg-slate-800 w-10 h-10 rounded-xl flex items-center justify-center mb-4 text-slate-900 dark:text-slate-100 border border-slate-100 dark:border-slate-700/50">
        {icon}
      </div>
      <h3 className="text-sm font-black uppercase tracking-tight mb-2 text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{text}</p>
    </div>
  );
}

