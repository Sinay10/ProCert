'use client'

interface ModeIndicatorProps {
  mode: 'rag' | 'enhanced'
}

export function ModeIndicator({ mode }: ModeIndicatorProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
        mode === 'rag'
          ? 'bg-primary-50 text-primary-700 border-primary-200/70'
          : 'bg-warning-50 text-warning-700 border-warning-200/70'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          mode === 'rag' ? 'bg-primary-600' : 'bg-warning-600'
        }`}
      />
      {mode === 'rag' ? 'Curated' : 'Enhanced'}
    </span>
  )
}
