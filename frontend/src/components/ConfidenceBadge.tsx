import type { ConfidenceLabel } from '../types'

const STYLE_BY_CONFIDENCE: Record<ConfidenceLabel, string> = {
  'High Confidence': 'bg-emerald-100 text-emerald-800',
  'Medium Confidence': 'bg-amber-100 text-amber-800',
  'Low Confidence': 'bg-rose-100 text-rose-800',
  'AI Inferred': 'bg-[#eaf1fd] text-[#1151de] font-dmsans',
}

interface ConfidenceBadgeProps {
  value: ConfidenceLabel
}

export function ConfidenceBadge({ value }: ConfidenceBadgeProps) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STYLE_BY_CONFIDENCE[value]}`}>{value}</span>
}
