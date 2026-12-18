'use client'

interface ModeSelectorProps {
  currentMode: 'rag' | 'enhanced'
  onModeChange: (mode: 'rag' | 'enhanced') => void
  compact?: boolean
}

export function ModeSelector({ currentMode, onModeChange, compact = false }: ModeSelectorProps) {
  return (
    <div>
      <label className={compact ? 'sr-only' : 'block text-sm font-medium text-secondary-700 mb-1'}>
        Response Mode
      </label>
      <div className="inline-flex w-full rounded-lg border border-secondary-200 bg-secondary-100/70 p-0.5">
        <button
          type="button"
          onClick={() => onModeChange('rag')}
          className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
            currentMode === 'rag'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-transparent text-secondary-700 hover:text-secondary-900'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                currentMode === 'rag' ? 'bg-primary-200' : 'bg-primary-600'
              }`}
            />
            Curated Only
          </div>
        </button>

        <button
          type="button"
          onClick={() => onModeChange('enhanced')}
          className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
            currentMode === 'enhanced'
              ? 'bg-warning-600 text-white shadow-sm'
              : 'bg-transparent text-secondary-700 hover:text-secondary-900'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                currentMode === 'enhanced' ? 'bg-warning-200' : 'bg-warning-600'
              }`}
            />
            Enhanced
          </div>
        </button>
      </div>

      <div className={compact ? 'mt-1 text-[11px] text-secondary-500' : 'mt-1.5 text-xs text-secondary-500'}>
        {currentMode === 'rag'
          ? 'Uses only curated study materials'
          : 'Includes additional AWS knowledge when needed'}
      </div>
    </div>
  )
}
