import { normalStages, stageLabels, type Stage } from '../types/orders'

export function StageTracker({ stage, heldFrom }: { stage: Stage; heldFrom: Stage | null }) {
  const progressStage = stage === 'ON_HOLD' ? heldFrom : stage
  const progressIndex = normalStages.findIndex(step => step === progressStage)

  return <ol className="stage-progress" aria-label="Stage progress">
    {normalStages.map((step, index) => <li key={step}
      className={index <= progressIndex ? 'reached' : undefined}
      aria-current={index === progressIndex ? 'step' : undefined}
    >{stageLabels[step]}</li>)}
  </ol>
}
