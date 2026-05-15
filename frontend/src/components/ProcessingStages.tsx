
const STAGES = [
  'Transcript received',
  'Extracting medical events',
  'Organizing chronology',
  'Generating timeline',
]

interface ProcessingStagesProps {
  currentStage: number
}

export function ProcessingStages({ currentStage }: ProcessingStagesProps) {
  return (
    <div className="rounded-2xl border border-[#1151de] bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold tracking-wide text-[#1151de] font-dmsans">AI Extraction Pipeline</h3>
      <ul className="mt-3 space-y-2 text-sm text-slate-700 font-plusjakarta">
        {STAGES.map((stage, index) => {
          const done = index < currentStage
          const active = index === currentStage
          return (
            <li key={stage} className="flex items-center gap-3">
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold border-2 ${
                  done
                    ? 'bg-[#1151de] text-white border-[#1151de]'
                    : active
                      ? 'bg-white text-[#1151de] border-[#1151de] animate-pulse'
                      : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}
                aria-label={done ? 'Completed' : active ? 'In progress' : 'Pending'}
              >
                {done ? (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ) : active ? (
                  <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                ) : (
                  <span> </span>
                )}
              </span>
              <span className={done ? 'text-slate-600' : active ? 'font-medium text-[#1151de] font-dmsans' : 'text-slate-400'}>
                {stage}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
