import React, { useState } from 'react';
import { FilterOptions } from './interfaces';

interface SearchFiltersProps {
  filters: FilterOptions;
  onSearch: (params: {
    property_type: string;
    bhk: number | null;
    budget_cr: number | null;
    location: string;
    status: string;
    mode: 'STRICT' | 'FLEXIBLE';
  }) => void;
  loading: boolean;
}

export default function SearchFilters({ filters, onSearch, loading }: SearchFiltersProps) {
  const [propertyType, setPropertyType] = useState('');
  const [bhk, setBhk] = useState('');
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState<'STRICT' | 'FLEXIBLE'>('STRICT');

  const [locationSearch, setLocationSearch] = useState('');
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  const selectedLocation = filters.locations.find(
    (item) => item.toLowerCase() === location.toLowerCase()
  );
  const visibleLocationSearch = location && !selectedLocation ? '' : locationSearch;

  const filteredLocations = filters.locations.filter(loc =>
    loc.toLowerCase().includes(visibleLocationSearch.toLowerCase())
  );
  const typedLocation = visibleLocationSearch.trim();
  const hasExactLocation = filters.locations.some(
    (item) => item.toLowerCase() === typedLocation.toLowerCase()
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Parse BHK
    let bhkNum: number | null = null;
    if (bhk) {
      const match = bhk.match(/\d+/);
      if (match) {
        bhkNum = parseInt(match[0], 10);
      }
    }

    // Parse Budget
    const budgetNum = budget ? parseFloat(budget) : null;

    onSearch({
      property_type: propertyType,
      bhk: bhkNum,
      budget_cr: budgetNum,
      location: selectedLocation || locationSearch.trim(),
      status: status,
      mode: mode,
    });
  };

  return (
    <form onSubmit={handleSearchSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-1 border-b border-slate-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Your search</h2>
          <p className="mt-1 text-sm text-slate-500">Choose what matters. Leave a field open to include all options.</p>
        </div>
        <span className="text-xs font-medium text-slate-400">{filters.locations.length} locations available</span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        
        {/* 1. Property Type Dropdown */}
        <div>
          <label htmlFor="property-type" className="mb-2 block text-sm font-semibold text-slate-700">Property type</label>
          <select
            id="property-type"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          >
            <option value="">All Types</option>
            {filters.property_types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* 2. BHK Dropdown */}
        <div>
          <label htmlFor="bhk" className="mb-2 block text-sm font-semibold text-slate-700">Bedrooms</label>
          <select
            id="bhk"
            value={bhk}
            onChange={(e) => setBhk(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          >
            <option value="">All BHKs</option>
            {filters.bhks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Budget Input */}
        <div>
          <label htmlFor="budget" className="mb-2 block text-sm font-semibold text-slate-700">Maximum budget <span className="font-normal text-slate-500">(₹ Cr)</span></label>
          <input
            id="budget"
            type="number"
            step="0.01"
            min="0"
            placeholder="e.g. 1.20"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          />
        </div>

        {/* 4. Searchable Location Auto-complete Dropdown */}
        <div className="relative">
          <label htmlFor="location-search" className="mb-2 block text-sm font-semibold text-slate-700">Location</label>
          <input
            id="location-search"
            type="text"
            placeholder="Search Location..."
            value={visibleLocationSearch}
            onFocus={() => {
              if (selectedLocation) setLocationSearch('');
              setShowLocationDropdown(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setShowLocationDropdown(false);
              if (event.key === 'Enter' && filteredLocations.length === 1) {
                event.preventDefault();
                setLocation(filteredLocations[0]);
                setLocationSearch(filteredLocations[0]);
                setShowLocationDropdown(false);
              }
            }}
            onChange={(e) => {
              setLocationSearch(e.target.value);
              setLocation('');
            }}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showLocationDropdown}
            aria-controls="location-options"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 pr-20 text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {showLocationDropdown && (
            <div id="location-options" role="listbox" className="absolute z-20 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <button
                type="button"
                role="option"
                aria-selected={!selectedLocation}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-500 transition hover:bg-slate-50"
                onClick={() => {
                  setLocation('');
                  setLocationSearch('');
                  setShowLocationDropdown(false);
                }}
              >
                Clear / All Locations
              </button>
              {filteredLocations.map((loc) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedLocation === loc}
                  key={loc}
                  onClick={() => {
                    setLocation(loc);
                    setLocationSearch(loc);
                    setShowLocationDropdown(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                    selectedLocation === loc ? 'bg-blue-50 font-semibold text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {loc}
                </button>
              ))}
              {typedLocation && !hasExactLocation && (
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => {
                    setLocation('');
                    setLocationSearch(typedLocation);
                    setShowLocationDropdown(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-blue-700 transition hover:bg-blue-50"
                >
                  Search using “{typedLocation}”
                </button>
              )}
            </div>
          )}
          {selectedLocation && (
            <span className="pointer-events-none absolute right-3 top-[39px] rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              Selected
            </span>
          )}
          <p className="mt-1.5 text-xs text-slate-400">Browse all inventory locations or search using any location you type.</p>
        </div>

        {/* 5. Status Dropdown */}
        <div>
          <label htmlFor="property-status" className="mb-2 block text-sm font-semibold text-slate-700">Status</label>
          <select
            id="property-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          >
            <option value="">All Statuses</option>
            {filters.statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Search Mode Toggle */}
        <div className="flex flex-col justify-end">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Match mode</span>
          <div className="flex space-x-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('STRICT')}
              className={`flex-1 text-center py-2 text-sm font-medium rounded-md transition ${
                mode === 'STRICT'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Strict Match (5/5)
            </button>
            <button
              type="button"
              onClick={() => setMode('FLEXIBLE')}
              className={`flex-1 text-center py-2 text-sm font-medium rounded-md transition ${
                mode === 'FLEXIBLE'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flexible Match (3/5+)
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center space-x-2 rounded-xl bg-blue-700 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-wait disabled:bg-blue-300"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>Searching...</span>
            </>
          ) : (
            <span>FIND PROPERTIES</span>
          )}
        </button>
      </div>
    </form>
  );
}
