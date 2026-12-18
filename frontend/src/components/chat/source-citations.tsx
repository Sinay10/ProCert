'use client'

import { FileText, Sparkles } from 'lucide-react'

interface SourceCitationsProps {
  sources: string[]
  mode?: 'rag' | 'enhanced'
}

export function SourceCitations({ sources, mode }: SourceCitationsProps) {
  if (!sources || sources.length === 0) return null

  const curatedSources = sources.filter(
    (source) =>
      !source.toLowerCase().includes('claude') &&
      !source.toLowerCase().includes('general knowledge')
  )

  const claudeSources = sources.filter(
    (source) =>
      source.toLowerCase().includes('claude') ||
      source.toLowerCase().includes('general knowledge')
  )

  return (
    <div className="text-xs space-y-2">
      {/* Curated content sources */}
      {curatedSources.length > 0 && (
        <div className="bg-primary-50/60 border border-primary-200/80 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1.5">
            <FileText className="w-3.5 h-3.5 text-primary-700" strokeWidth={1.75} />
            <span className="font-medium text-primary-900">Curated Study Materials:</span>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {curatedSources.map((source, index) => (
              <li
                key={index}
                className="inline-flex items-center rounded-md bg-white border border-primary-200/70 px-2 py-0.5 font-mono text-[11px] text-secondary-700"
              >
                {source}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Additional context sources (enhanced mode) */}
      {mode === 'enhanced' && claudeSources.length > 0 && (
        <div className="bg-warning-50/70 border border-warning-200/80 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-warning-700" strokeWidth={1.75} />
            <span className="font-medium text-warning-900">Additional Context:</span>
          </div>
          <ul className="space-y-0.5">
            {claudeSources.map((source, index) => (
              <li key={index} className="text-warning-800">
                {source}
              </li>
            ))}
          </ul>
          <div className="mt-1 text-warning-700 text-[11px]">
            Note: Prioritize curated materials for certification preparation
          </div>
        </div>
      )}
    </div>
  )
}
