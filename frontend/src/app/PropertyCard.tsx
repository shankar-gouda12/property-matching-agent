import React from 'react';
import { PropertyMatch } from './interfaces';

interface PropertyCardProps {
  property: PropertyMatch;
}

const criteriaLabels: Record<keyof PropertyMatch['match_details'], string> = {
  property_type: 'Type',
  bhk: 'Bedrooms',
  budget: 'Budget',
  location: 'Location',
  status: 'Status',
};

function displayValue(value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined || value === '') return 'Not provided';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const { details, match_details: matchDetails } = property;
  const projectName = String(details['Project Name'] || details['Property Name'] || 'Unnamed project');
  const location = details.Location ? String(details.Location) : null;
  const scoreColor = property.score === '5/5'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : property.score.startsWith('4') || property.score.startsWith('3')
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div className="flex-1 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
              {details['Property Type'] ? String(details['Property Type']) : 'Property'}
            </p>
            <h3 className="mt-1 break-words text-xl font-bold tracking-tight text-slate-950">
              {projectName}
            </h3>
            {location && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                <svg className="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 21s7-5.3 7-12a7 7 0 1 0-14 0c0 6.7 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.2" strokeWidth="1.8" />
                </svg>
                {location}
              </p>
            )}
          </div>
          <span className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${scoreColor}`}>
            {property.score} match
          </span>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2.5">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="min-w-0 rounded-xl bg-slate-50 px-3 py-2.5">
              <dt className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400" title={key}>
                {key}
              </dt>
              <dd className="mt-1 break-words text-sm font-medium leading-5 text-slate-800">
                {displayValue(value)}
              </dd>
            </div>
          ))}
          {Object.keys(details).length === 0 && (
            <div className="col-span-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
              No property details were provided.
            </div>
          )}
        </dl>
      </div>

      <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">Match breakdown</p>
        <ul className="flex flex-wrap gap-2">
          {(Object.keys(criteriaLabels) as Array<keyof PropertyMatch['match_details']>).map((key) => (
            <li
              key={key}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                matchDetails[key]
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span aria-hidden="true">{matchDetails[key] ? '✓' : '–'}</span>
              {criteriaLabels[key]}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
