'use client';

import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import SearchFilters from './SearchFilters';
import PropertyResults from './PropertyResults';
import { FilterOptions, PropertyMatch } from './interfaces';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api';
const LIVE_INVENTORY_POLL_MS = 31_000;

interface LoginResponse {
  access_token: string;
  username: string;
}

interface SearchCriteria {
  property_type: string;
  bhk: number | null;
  budget_cr: number | null;
  location: string;
  status: string;
  mode: 'STRICT' | 'FLEXIBLE';
}

export default function Home() {
  const [filters, setFilters] = useState<FilterOptions>({
    property_types: [],
    bhks: [],
    locations: [],
    statuses: [],
  });
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [refreshingInventory, setRefreshingInventory] = useState(false);
  const [matches, setMatches] = useState<PropertyMatch[]>([]);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [lastCriteria, setLastCriteria] = useState<SearchCriteria | null>(null);
  const [inventoryUpdatedAt, setInventoryUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const signOut = useCallback(() => {
    sessionStorage.removeItem('property-matching-session');
    setAccessToken(null);
    setUsername(null);
    setMatches([]);
    setSearchPerformed(false);
  }, []);

  const authorizedFetch = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const token = accessToken || sessionStorage.getItem('property-matching-session');
      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.status === 401) {
        signOut();
        throw new Error('Your session has expired. Please sign in again.');
      }
      return response;
    },
    [accessToken, signOut]
  );

  const fetchFilters = useCallback(
    async (showLoading = true) => {
      try {
        if (showLoading) setLoadingFilters(true);
        setError(null);
        const res = await authorizedFetch('/filters');
        if (!res.ok) {
          throw new Error('Failed to retrieve filter options from backend.');
        }
        const data = await res.json();
        setFilters(data);
        setInventoryUpdatedAt(new Date());
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error occurred connecting to the backend server.');
      } finally {
        if (showLoading) setLoadingFilters(false);
      }
    },
    [authorizedFetch]
  );

  // Check existing session on load
  useEffect(() => {
    const token = sessionStorage.getItem('property-matching-session');
    if (!token) {
      const timer = setTimeout(() => setCheckingSession(false), 0);
      return () => clearTimeout(timer);
    }
    fetch(`${API_BASE_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const user = await response.json();
        setAccessToken(token);
        setUsername(user.username);
      })
      .catch(() => sessionStorage.removeItem('property-matching-session'))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const timer = setTimeout(() => {
      void fetchFilters();
    }, 0);
    return () => clearTimeout(timer);
  }, [accessToken, fetchFilters]);

  const handleSearch = async (params: SearchCriteria) => {
    try {
      setLoadingSearch(true);
      setError(null);

      const response = await authorizedFetch('/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to retrieve search results.');
      }

      const data = await response.json();
      setMatches(data.matches);
      setSearchPerformed(true);
      setLastCriteria(params);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Server connection failed.');
    } finally {
      setLoadingSearch(false);
    }
  };

  useEffect(() => {
    if (!accessToken) return;

    const refreshLiveInventory = async () => {
      try {
        await fetchFilters(false);
        if (!lastCriteria) return;

        const response = await authorizedFetch('/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lastCriteria),
        });
        if (!response.ok) return;

        const data = await response.json();
        setMatches(data.matches);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to refresh live inventory.');
      }
    };

    const intervalId = window.setInterval(refreshLiveInventory, LIVE_INVENTORY_POLL_MS);
    return () => window.clearInterval(intervalId);
  }, [accessToken, authorizedFetch, fetchFilters, lastCriteria]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      setError(null);
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Unable to sign in.');
      const login = data as LoginResponse;
      sessionStorage.setItem('property-matching-session', login.access_token);
      setAccessToken(login.access_token);
      setUsername(login.username);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const refreshInventory = async () => {
    try {
      setRefreshingInventory(true);
      setError(null);
      const response = await authorizedFetch('/inventory/refresh', { method: 'POST' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Unable to refresh inventory.');
      }
      await fetchFilters(false);

      if (lastCriteria) {
        const searchResponse = await authorizedFetch('/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lastCriteria),
        });
        if (!searchResponse.ok) {
          const data = await searchResponse.json();
          throw new Error(data.detail || 'Unable to refresh search results.');
        }
        const data = await searchResponse.json();
        setMatches(data.matches);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to refresh inventory.');
    } finally {
      setRefreshingInventory(false);
    }
  };

  if (checkingSession) {
    return <main className="min-h-screen bg-slate-50" />;
  }

  if (!accessToken) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10 text-slate-900">
        <form onSubmit={handleLogin} className="w-full max-w-md bg-white border border-slate-200 shadow-sm rounded-lg p-8 space-y-6">
          <div>
            <p className="text-sm font-semibold text-blue-700">PROPERTY MATCHING AGENT</p>
            <h1 className="mt-2 text-2xl font-bold">Sign in</h1>
            <p className="mt-2 text-sm text-slate-600">Use an account approved by your administrator.</p>
          </div>
          {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-2">Email or username</label>
            <input id="username" name="username" required autoComplete="username" className="w-full rounded-md border border-slate-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="w-full rounded-md border border-slate-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button type="submit" className="w-full rounded-md bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700">Sign in</button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10.5 12 3l9 7.5M5.25 9.5V21h13.5V9.5M9 21v-6h6v6" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Property Match</h1>
              <p className="text-xs text-slate-400">Live inventory search</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Sheet syncs every 30 seconds
            </span>
            <button
              onClick={refreshInventory}
              disabled={refreshingInventory}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
            >
              <svg className={`h-4 w-4 ${refreshingInventory ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M5.6 9A7 7 0 0 1 17.5 6.5L20 9M4 15l2.5 2.5A7 7 0 0 0 18.4 15" />
              </svg>
              {refreshingInventory ? 'Refreshing…' : 'Refresh inventory'}
            </button>
            <button onClick={signOut} className="rounded-lg px-2 py-2 text-sm font-medium text-slate-300 transition hover:text-white">
              Sign out{username ? ` · ${username}` : ''}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-9 sm:px-6 lg:px-8">
        <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Property discovery</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Find the right place.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Set your requirements and compare matching homes directly with the latest inventory.
            </p>
          </div>
          <p className="text-xs text-slate-500" aria-live="polite">
            {inventoryUpdatedAt
              ? `Inventory checked ${inventoryUpdatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
              : 'Connecting to inventory…'}
          </p>
        </section>

        {/* Error message Alert */}
        {error && (
          <div role="alert" className="flex items-center space-x-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <svg className="w-6 h-6 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="text-sm font-semibold">{error}</div>
          </div>
        )}

        {/* Loading filters state */}
        {loadingFilters ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-4"></div>
            <p className="text-slate-500 font-medium">Reading inventory to build configuration filters...</p>
          </div>
        ) : (
          <SearchFilters filters={filters} onSearch={handleSearch} loading={loadingSearch} />
        )}

        {/* Results Component */}
        <PropertyResults matches={matches} searchPerformed={searchPerformed} reqCriteria={lastCriteria} />
      </div>
    </main>
  );
}
