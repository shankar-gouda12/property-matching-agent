import React from 'react';
import { PropertyMatch } from './interfaces';
import PropertyCard from './PropertyCard';

interface PropertyResultsProps {
  matches: PropertyMatch[];
  searchPerformed: boolean;
  reqCriteria: {
    property_type?: string;
    bhk?: number | null;
    budget_cr?: number | null;
    location?: string;
    status?: string;
  } | null;
}

export default function PropertyResults({ matches, searchPerformed, reqCriteria }: PropertyResultsProps) {
  if (!searchPerformed) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <svg className="mx-auto mb-4 h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <h3 className="text-base font-semibold text-slate-800">Your matches will appear here</h3>
        <p className="mt-1 text-sm text-slate-500">Set your preferences above to explore the live property inventory.</p>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-xl font-bold text-amber-700">
          —
        </div>
        <h3 className="text-lg font-bold text-slate-900">No properties matched this search.</h3>
        
        {reqCriteria && (
          <div className="inline-block max-w-md w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm text-slate-600">
            <span className="mb-1 block font-bold text-slate-800">Search criteria</span>
            <ul className="list-disc pl-5 space-y-1">
              {reqCriteria.property_type && <li>Property Type: {reqCriteria.property_type}</li>}
              {reqCriteria.bhk && <li>BHK: {reqCriteria.bhk} BHK</li>}
              {reqCriteria.budget_cr && <li>Budget: ₹{reqCriteria.budget_cr} Cr</li>}
              {reqCriteria.location && <li>Location: {reqCriteria.location}</li>}
              {reqCriteria.status && <li>Status: {reqCriteria.status}</li>}
            </ul>
          </div>
        )}
        <p className="text-sm text-slate-500">Try broadening your budget or switching to flexible matching.</p>
      </div>
    );
  }

  return (
    <section aria-live="polite" className="space-y-5">
      <div className="flex flex-col gap-1 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Search results</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            {matches.length} {matches.length === 1 ? 'property' : 'properties'} found
          </h2>
        </div>
        <p className="text-sm text-slate-500">Showing all inventory details for each match</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {matches.map((item, index) => (
          <PropertyCard key={index} property={item} />
        ))}
      </div>
    </section>
  );
}
