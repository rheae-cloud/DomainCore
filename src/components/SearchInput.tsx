/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Search, Loader2 } from "lucide-react";
import React, { useState } from "react";

interface SearchInputProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
}

export function SearchInput({ onSearch, isLoading }: SearchInputProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative max-w-2xl mx-auto">
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for your next premium domain..."
          className="block w-full pl-11 pr-24 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-50 dark:focus:ring-blue-900/20 focus:border-blue-500 dark:focus:border-blue-500 outline-none text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-lg transition-all shadow-sm"
          disabled={isLoading}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2">
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="bg-slate-900 dark:bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors h-10 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Searching</span>
              </>
            ) : (
              <span>Search</span>
            )}
          </button>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400 font-medium">
        Example: <span className="text-blue-600 dark:text-blue-400 cursor-pointer hover:underline" onClick={() => { setQuery("AI Startup"); onSearch("AI Startup"); }}>AI Startup</span>, 
        <span className="text-blue-600 dark:text-blue-400 cursor-pointer hover:underline ml-1" onClick={() => { setQuery("Crypto Vault"); onSearch("Crypto Vault"); }}>Crypto Vault</span>
      </p>
    </form>
  );
}
