import type { TimelineResponse } from '../types'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function generateTimeline(transcript: string): Promise<TimelineResponse> {
  const response = await fetch(`${API_BASE}/api/timeline/extract`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transcript }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Timeline generation failed')
  }

  return (await response.json()) as TimelineResponse
}
