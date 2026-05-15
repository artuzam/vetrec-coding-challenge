import type { TimelineEvent } from '../types'
import { ConfidenceBadge } from './ConfidenceBadge'

interface TimelineProps {
  events: TimelineEvent[]
  expandedId: string | null
  onToggle: (event: TimelineEvent) => void
}

const OUTLINE_BY_TYPE: Record<TimelineEvent['event_type'], { border: string; rail: string; bg: string; text: string }> = {
  history: { border: 'border-stone-300', rail: 'bg-stone-300', bg: 'bg-stone-50/40', text: 'text-stone-700' },
  physical_exam: { border: 'border-sky-200', rail: 'bg-sky-200', bg: 'bg-sky-50/40', text: 'text-sky-700' },
  vitals: { border: 'border-teal-200', rail: 'bg-teal-200', bg: 'bg-teal-50/40', text: 'text-teal-700' },
  diagnostic: { border: 'border-amber-200', rail: 'bg-amber-200', bg: 'bg-amber-50/40', text: 'text-amber-700' },
  treatment: { border: 'border-rose-200', rail: 'bg-rose-200', bg: 'bg-rose-50/40', text: 'text-rose-700' },
  recommendations: { border: 'border-indigo-200', rail: 'bg-indigo-200', bg: 'bg-indigo-50/40', text: 'text-indigo-700' },
}

function yearLabel(date: string): string {
  if (date === 'Unknown Date') return 'Unknown Date'
  return date.slice(0, 4)
}

function formatDisplayDate(date: string): string {
  if (date === 'Unknown Date') return date
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function prettyEventType(eventType: TimelineEvent['event_type']): string {
  return eventType.replace('_', ' ')
}

export function Timeline({ events, expandedId, onToggle }: TimelineProps) {
  const grouped = events.reduce<Record<string, TimelineEvent[]>>((acc, event) => {
    const year = yearLabel(event.display_date)
    acc[year] = [...(acc[year] ?? []), event]
    return acc
  }, {})

  const years = Object.keys(grouped).sort((a, b) => {
    if (a === 'Unknown Date') return 1
    if (b === 'Unknown Date') return -1
    return Number(b) - Number(a)
  })

  if (!events || events.length === 0) {
    return (
      <div className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-sm md:p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-900 font-dmsans">Medical Timeline</h2>
        <p className="mt-1 text-sm text-slate-500 font-plusjakarta">No events found for this transcript.</p>
      </div>
    )
  }

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-sm md:p-8">
      <h2 className="text-lg font-semibold text-slate-900 font-dmsans">Medical Timeline</h2>
      <p className="mt-1 text-sm text-slate-500 font-plusjakarta">Most recent events appear first. Expand a card to inspect supporting details.</p>

      <div className="mt-8 space-y-10">
        {years.map((year) => (
          <section key={year}>
            <h3 className="mb-5 border-b border-slate-200 pb-2 text-sm font-semibold uppercase tracking-[0.12em] text-slate-900 font-dmsans">{year}</h3>

            <div className="space-y-5">
              {grouped[year].map((event) => {
                const expanded = expandedId === event.id
                const colors = OUTLINE_BY_TYPE[event.event_type]

                return (
                  <article
                    key={event.id}
                    className={`relative overflow-hidden rounded-2xl border p-5 text-left transition md:p-6 ${colors.border} ${
                      expanded ? `${colors.bg} shadow-sm` : 'bg-white hover:bg-slate-50/80'
                    }`}
                  >
                    <div className={`absolute left-0 top-0 h-full w-1 ${colors.rail}`} aria-hidden="true" />
                    <div className="pl-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className={`text-xs font-medium uppercase tracking-wide ${colors.text} font-dmsans`}>{prettyEventType(event.event_type)}</p>
                            <p className="text-xs text-slate-500 font-plusjakarta">{formatDisplayDate(event.display_date)}</p>
                          </div>
                          <h4 className="text-lg font-semibold text-slate-900 font-dmsans">{event.title}</h4>
                        </div>
                        <ConfidenceBadge value={event.confidence_label} />
                      </div>

                      <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 font-plusjakarta">{event.summary}</p>

                      <button
                        type="button"
                        onClick={() => onToggle(event)}
                        className="mt-4 inline-flex items-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 transition hover:bg-[#eaf1fd] font-dmsans"
                        aria-expanded={expanded}
                      >
                        {expanded ? 'Hide details' : 'Show details'}
                      </button>

                      {expanded && (
                        <div className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-white/80 p-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div>
                              <p className="text-xs uppercase tracking-wide text-slate-900 font-dmsans">Date</p>
                              <p className="mt-1 text-sm text-slate-700 font-plusjakarta">{event.display_date}</p>
                            </div>
                            <div>
                              <p className="text-xs uppercase tracking-wide text-slate-900 font-dmsans">Event Type</p>
                              <p className="mt-1 text-sm text-slate-700 font-plusjakarta">{prettyEventType(event.event_type)}</p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs uppercase tracking-wide text-slate-900 font-dmsans">Source Snippet</p>
                            <blockquote className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 font-plusjakarta">
                              {event.source_snippet}
                            </blockquote>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
