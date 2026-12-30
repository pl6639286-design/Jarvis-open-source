import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTaskPlan, createInitialTaskRun } from './taskPlanner';
import { buildDemoReply } from './providerAdapter';
import { formatSessionAsJson, formatSessionAsMarkdown } from './storage';

test('buildTaskPlan creates 5-stage plan for portfolio website prompts', () => {
  const plan = buildTaskPlan('Build a portfolio website');
  assert.equal(plan.length, 5);
  assert.equal(plan[0].title, 'Parse Design Brief');
  assert.ok(plan[plan.length - 1].title.includes('Verify'));
});

test('buildTaskPlan creates safe shortcut plan for YouTube/Chrome tasks', () => {
  const plan = buildTaskPlan('Close all YouTube tabs in Chrome');
  assert.equal(plan.length, 4);
  assert.match(plan[2].detail, /ctrl\+w/i);
});

test('createInitialTaskRun starts with active step 1 and queued step 2', () => {
  const { run } = createInitialTaskRun('Build a portfolio website', 'Demo Simulation');
  assert.equal(run.status, 'running');
  assert.equal(run.steps[0].status, 'active');
  assert.equal(run.steps[1].status, 'queued');
  assert.ok(run.logs.length >= 2);
  assert.equal(run.trend.length, 1);
});

test('buildDemoReply handles portfolio, media, and sleep commands', () => {
  assert.match(buildDemoReply('Build a portfolio website').reply, /5-stage/i);
  assert.equal(buildDemoReply('Play Akshay Kumar comedy movie on YouTube').intent, 'media_control');
  assert.equal(buildDemoReply('Put laptop to sleep').intent, 'system_command');
});

test('session export formats Markdown and JSON cleanly', () => {
  const session = {
    id: 's1',
    title: 'Portfolio Build',
    updatedAt: '2026-12-28T00:00:00.000Z',
    messages: [
      { id: 'm1', role: 'user' as const, content: 'Build a portfolio website', timestamp: '2026-12-28T00:00:00.000Z' },
      { id: 'm2', role: 'assistant' as const, content: 'Ready Sir!', timestamp: '2026-12-28T00:00:05.000Z' },
    ],
  };
  const md = formatSessionAsMarkdown(session);
  assert.match(md, /# Portfolio Build/);
  assert.match(md, /### User/);
  assert.match(md, /### J\.A\.R\.V\.I\.S\./);
  const parsed = JSON.parse(formatSessionAsJson(session));
  assert.equal(parsed.messages.length, 2);
});
