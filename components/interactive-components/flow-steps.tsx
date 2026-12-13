"use client";

import { CodePane, StepsFigure } from "./process-steps";

export interface FlowStep {
  title: string;
  description: string;
  code?: string;
  details?: string;
}

export interface FlowStepsProps {
  steps: FlowStep[];
}

/*
  The same quiet step list as ProcessSteps, read in order: Back and Next sit
  in the head and the foot says where you are. The list already names each
  step, so the detail starts with what happens in it.
*/
export function FlowSteps({ steps }: FlowStepsProps) {
  if (!steps?.length) return null;

  return (
    <StepsFigure
      title="Request flow"
      stepper
      listWidth="wide"
      labels={steps.map((step) => step.title)}
      panels={steps.map((step) => (
        <>
          <p className="text-ink">{step.description}</p>
          {step.code ? <CodePane code={step.code} /> : null}
          {step.details ? (
            <p className="text-caption text-ink-2">{step.details}</p>
          ) : null}
        </>
      ))}
    />
  );
}
