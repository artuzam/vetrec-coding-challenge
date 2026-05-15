import type { PatientSummary } from '../types'

interface SummaryCardProps {
  summary: PatientSummary
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-900 font-dmsans">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-slate-500 font-plusjakarta">None identified</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm text-slate-700 font-plusjakarta">
          {items.map((item) => (
            <li key={item}>- {item}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function SummaryCard({ summary }: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900 font-dmsans">AI Patient Summary</h3>
      <p className="mt-1 text-xs text-slate-500 font-plusjakarta">Generated overview for rapid chart orientation.</p>

      <div className="mt-4 space-y-4">
        <Section title="Chronic Conditions" items={summary.chronic_conditions} />
        <Section title="Active Medications" items={summary.active_medications} />
        <Section title="Major Alerts" items={summary.major_alerts} />
        <Section title="Recurring Issues" items={summary.recurring_issues} />
      </div>
    </div>
  )
}
