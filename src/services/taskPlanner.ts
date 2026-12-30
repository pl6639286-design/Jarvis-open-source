import type { AgentLogEntry, PipelineStep, ProjectionPoint, TaskRun } from '../types';

export interface PlannedStepTemplate {
  title: string;
  detail: string;
  logStart: string;
  logDone: string;
  estTokens: number;
  cpuPeak: number;
  ramPeak: number;
}

export function buildTaskPlan(prompt: string): PlannedStepTemplate[] {
  const lower = prompt.toLowerCase();

  if (/(portfolio|website|landing|web app|ui|dashboard|frontend|react)/.test(lower)) {
    return [
      {
        title: 'Parse Design Brief',
        detail: 'Extract goals, layout structure, and responsive breakpoints',
        logStart: 'Analyzing prompt intent and visual token constraints...',
        logDone: 'Brief structured: responsive layout + motion specs locked.',
        estTokens: 420,
        cpuPeak: 24,
        ramPeak: 38,
      },
      {
        title: 'Architect Modules',
        detail: 'Define component tree, state store, and storage adapter',
        logStart: 'Drafting modular TypeScript folder structure...',
        logDone: 'Component graph ready (6 UI modules, 1 store, 2 adapters).',
        estTokens: 690,
        cpuPeak: 42,
        ramPeak: 46,
      },
      {
        title: 'Generate Layout & Motion',
        detail: 'Compose glass surfaces, grid rhythm, and 60 Hz springs',
        logStart: 'Synthesizing frosted-glass panels and spring keyframes...',
        logDone: 'UI shell compiled with GPU-composited transitions.',
        estTokens: 1180,
        cpuPeak: 64,
        ramPeak: 54,
      },
      {
        title: 'Wire Interactive State',
        detail: 'Connect chat sessions, filters, forms, and persistence',
        logStart: 'Binding event handlers and localStorage adapter...',
        logDone: 'All interactive controls wired with state persistence.',
        estTokens: 860,
        cpuPeak: 48,
        ramPeak: 52,
      },
      {
        title: 'Verify & Project Output',
        detail: 'Run layout sanity checks and prepare live preview',
        logStart: 'Validating contrast ratios, 60 Hz frame budget, and overflow...',
        logDone: 'Verification green. Projection ready for inspection.',
        estTokens: 510,
        cpuPeak: 31,
        ramPeak: 44,
      },
    ];
  }

  if (/(youtube|chrome|tab|video|song|movie|play|search|open|close|sleep)/.test(lower)) {
    return [
      {
        title: 'Classify Voice Intent',
        detail: 'Separate desktop action vs. multi-turn conversation',
        logStart: `Routing command "${prompt.slice(0, 48)}" through Smart Router...`,
        logDone: 'Intent mapped to PC automation action (auto-collapse HUD ready).',
        estTokens: 210,
        cpuPeak: 18,
        ramPeak: 34,
      },
      {
        title: 'Snapshot Window Tree',
        detail: 'Read active window titles & controls (UI tree text)',
        logStart: 'Capturing lightweight UI Automation tree (no heavy PNG unless Vision ON)...',
        logDone: 'Active windows indexed cleanly in 0.42s.',
        estTokens: 390,
        cpuPeak: 28,
        ramPeak: 41,
      },
      {
        title: 'Plan Safe Action',
        detail: 'Prefer reliable shortcuts (ctrl+w, Enter, URL) over brittle clicks',
        logStart: 'Selecting loop-safe shortcut/PowerShell execution strategy...',
        logDone: 'Action plan validated with risk guard clear.',
        estTokens: 340,
        cpuPeak: 32,
        ramPeak: 42,
      },
      {
        title: 'Execute & Confirm',
        detail: 'Dispatch bridge payload and synthesize concise spoken reply',
        logStart: 'Preparing windows-use task instruction and response...',
        logDone: 'Execution summary ready for desktop bridge or local script.',
        estTokens: 260,
        cpuPeak: 22,
        ramPeak: 37,
      },
    ];
  }

  return [
    {
      title: 'Interpret Request',
      detail: 'Load rolling chat context and system instructions',
      logStart: 'Reading active session context and system persona...',
      logDone: 'Context window assembled with multi-turn memory.',
      estTokens: 310,
      cpuPeak: 22,
      ramPeak: 36,
    },
    {
      title: 'Plan Reasoning Steps',
      detail: 'Break prompt into structured execution milestones',
      logStart: 'Decomposing objective into parallelizable stages...',
      logDone: 'Execution graph verified with 4 milestones.',
      estTokens: 540,
      cpuPeak: 38,
      ramPeak: 45,
    },
    {
      title: 'Synthesize Output',
      detail: 'Generate clear, actionable response via selected adapter',
      logStart: 'Streaming neural synthesis across active model endpoint...',
      logDone: 'Structured response verified against constraints.',
      estTokens: 780,
      cpuPeak: 52,
      ramPeak: 49,
    },
    {
      title: 'Finalize & Persist',
      detail: 'Save session transcript and update telemetry curve',
      logStart: 'Writing session snapshot to storage adapter...',
      logDone: 'Session persisted and projection finalized.',
      estTokens: 190,
      cpuPeak: 19,
      ramPeak: 35,
    },
  ];
}

export function createInitialTaskRun(prompt: string, providerLabel: string): {
  run: TaskRun;
  plan: PlannedStepTemplate[];
} {
  const plan = buildTaskPlan(prompt);
  const now = new Date();
  const timeStr = now.toTimeString().slice(0, 8);

  const steps: PipelineStep[] = plan.map((tpl, idx) => ({
    id: `step_${idx + 1}`,
    title: tpl.title,
    detail: tpl.detail,
    status: idx === 0 ? 'active' : idx === 1 ? 'queued' : 'pending',
    progress: idx === 0 ? 12 : 0,
  }));

  const logs: AgentLogEntry[] = [
    {
      id: `log_0`,
      time: timeStr,
      level: 'info',
      message: `Initialized pipeline for: "${prompt.slice(0, 72)}"`,
    },
    {
      id: `log_1`,
      time: timeStr,
      level: 'step',
      message: `[${providerLabel}] ${plan[0].logStart}`,
    },
  ];

  const trend: ProjectionPoint[] = [{ step: 0, completion: 0, label: 'Start' }];

  return {
    plan,
    run: {
      id: `task_${Date.now().toString(36)}`,
      prompt,
      startedAt: now.toISOString(),
      status: 'running',
      completionPct: 4,
      etaSeconds: plan.length * 2,
      providerLabel,
      steps,
      logs,
      trend,
      cpuPct: plan[0].cpuPeak,
      ramPct: plan[0].ramPeak,
      tokensEst: plan[0].estTokens,
    },
  };
}

export function createIdleTaskRun(): TaskRun {
  return {
    id: 'idle_projection',
    prompt: 'Submit a task (e.g. "Build a portfolio website") to launch the holographic pipeline.',
    startedAt: new Date().toISOString(),
    status: 'idle',
    completionPct: 0,
    etaSeconds: 0,
    providerLabel: 'Demo Simulation',
    steps: [
      { id: 's1', title: 'Parse Request', detail: 'Awaiting prompt or voice wake trigger', status: 'pending', progress: 0 },
      { id: 's2', title: 'Plan Pipeline', detail: 'Generate ordered task stages & resource budget', status: 'pending', progress: 0 },
      { id: 's3', title: 'Project Output', detail: 'Render live wireframe preview & trend curve', status: 'pending', progress: 0 },
      { id: 's4', title: 'Stream Logs', detail: 'Write monospace execution feed & persist session', status: 'pending', progress: 0 },
    ],
    logs: [
      {
        id: 'idle_l1',
        time: new Date().toTimeString().slice(0, 8),
        level: 'info',
        message: 'J.A.R.V.I.S. projection engine ready at 60 Hz locked cadence.',
      },
      {
        id: 'idle_l2',
        time: new Date().toTimeString().slice(0, 8),
        level: 'info',
        message: 'Try: "Build a portfolio website" to preview live task execution.',
      },
    ],
    trend: [
      { step: 0, completion: 0, label: 'T0' },
      { step: 1, completion: 18, label: 'T1' },
      { step: 2, completion: 44, label: 'T2' },
      { step: 3, completion: 76, label: 'T3' },
      { step: 4, completion: 100, label: 'T4' },
    ],
    cpuPct: 12,
    ramPct: 31,
    tokensEst: 0,
  };
}
