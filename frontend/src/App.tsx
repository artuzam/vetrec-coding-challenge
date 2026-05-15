import { useMemo, useState } from 'react'

import { ProcessingStages } from './components/ProcessingStages'
import { SummaryCard } from './components/SummaryCard'
import { Timeline } from './components/Timeline'
import { EXAMPLE_TRANSCRIPT } from './data/exampleTranscript'
import { generateTimeline } from './lib/api'
import type { EventType, TimelineResponse } from './types'

const FILTER_OPTIONS: Array<{ label: string; value: EventType }> = [
  { label: 'History', value: 'history' },
  { label: 'Physical Exam', value: 'physical_exam' },
  { label: 'Vitals', value: 'vitals' },
  { label: 'Diagnostic', value: 'diagnostic' },
  { label: 'Treatment', value: 'treatment' },
  { label: 'Recommendations', value: 'recommendations' },
]

function App() {
  const [transcript, setTranscript] = useState('')
  const [result, setResult] = useState<TimelineResponse | null>(null)
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  // Default to all checked
  const [selectedTypes, setSelectedTypes] = useState<EventType[]>(FILTER_OPTIONS.map(o => o.value))
  const [loading, setLoading] = useState(false)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const filteredEvents = useMemo(() => {
    if (!result) return []
    return result.events.filter((event) => {
      // If all are checked, show all; if none, show none; else filter
      const typeMatches = selectedTypes.length === FILTER_OPTIONS.length || selectedTypes.includes(event.event_type)
      const query = searchTerm.trim().toLowerCase()
      const searchable = [event.title, event.summary, event.source_snippet].join(' ').toLowerCase()
      const searchMatches = query.length === 0 || searchable.includes(query)
      return typeMatches && searchMatches
    })
  }, [result, searchTerm, selectedTypes])

  async function handleGenerateTimeline() {
    if (!transcript.trim()) {
      setError('Please paste a transcript before generating a timeline.')
      return
    }

    setError(null)
    setLoading(true)
    setStage(0)

    const interval = window.setInterval(() => {
      setStage((current) => (current >= 3 ? 3 : current + 1))
    }, 800)

    try {
      const response = await generateTimeline(transcript)
      setResult(response)
      setExpandedEventId(response.events[0]?.id ?? null)
      setStage(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error while generating timeline.')
    } finally {
      window.clearInterval(interval)
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen px-5 py-12 md:px-10 md:py-14">
      <div className="mx-auto max-w-[1320px] space-y-10">
        <header className="space-y-2 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-[#1151de] md:text-5xl font-dmsans">VetRec Medical Timeline</h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-600 md:text-base font-plusjakarta">
            AI-powered veterinary history visualization for faster chronology review and safer clinical handoffs.
          </p>
        </header>

        <section className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-sm md:p-8">
          <label htmlFor="transcript" className="text-sm font-semibold text-slate-900 font-dmsans">
            Medical Transcript
          </label>
          <textarea
            id="transcript"
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder="Paste a veterinary medical transcript here..."
            className="mt-3 h-56 w-full rounded-2xl border border-[#1151de] bg-slate-50 px-5 py-4 text-sm leading-7 text-slate-800 outline-none transition focus:border-[#1151de] focus:bg-white font-plusjakarta"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerateTimeline}
              disabled={loading}
              className="rounded-lg bg-[#1151de] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0d3fa0] disabled:cursor-not-allowed disabled:bg-slate-500 font-dmsans"
            >
              {loading ? 'Generating...' : 'Generate Timeline'}
            </button>

            <button
              type="button"
              onClick={() => setTranscript(EXAMPLE_TRANSCRIPT)}
              className="rounded-lg border border-[#1151de] bg-white px-4 py-2 text-sm font-medium text-[#1151de] transition hover:bg-[#eaf1fd] font-dmsans"
            >
              Load Example Transcript
            </button>
          </div>

          {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
        </section>

        {loading && <ProcessingStages currentStage={stage} />}

        {result && !loading && (
          <section className="space-y-5">
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{result.disclaimer}</p>

            <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)] xl:gap-8">
              <aside className="space-y-5">
                <SummaryCard summary={result.patient_summary} />

                <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 font-dmsans">Search & Filter</h3>
                  <input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search conditions, meds, notes..."
                    className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#1151de] font-plusjakarta"
                  />

                  <div className="mt-4 flex flex-col gap-2.5">
                    {FILTER_OPTIONS.map((option) => (
                      <label key={option.value} className="flex items-center gap-2 text-xs font-plusjakarta">
                        <input
                          type="checkbox"
                          checked={selectedTypes.includes(option.value)}
                          onChange={() => {
                            if (selectedTypes.includes(option.value)) {
                              // If only one left, don't allow unchecking last
                              if (selectedTypes.length === 1) return;
                              setSelectedTypes(selectedTypes.filter((t) => t !== option.value))
                            } else {
                              // Add to selection
                              setSelectedTypes([...selectedTypes, option.value])
                            }
                          }}
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </div>
              </aside>

              <Timeline
                events={filteredEvents}
                expandedId={expandedEventId}
                onToggle={(event) => setExpandedEventId((current) => (current === event.id ? null : event.id))}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

export default App
