import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendHistoryEntry,
  createHistoryEntry,
  DEFAULT_SETTINGS,
  filterHistory,
  parseStoredHistory,
  parseStoredSettings,
} from './history';

test('appends newest entries first and caps history length', () => {
  const first = createHistoryEntry({
    id: '1',
    rawTranscript: 'Jarvis open youtube',
    command: 'open youtube',
    reply: 'Opening YouTube.',
    intent: 'open_app',
    actionSummary: 'Open Chrome to youtube.com',
    windowsUseTask: 'open youtube in chrome',
    source: 'voice',
  });
  const second = createHistoryEntry({
    id: '2',
    rawTranscript: 'Jarvis open whatsapp',
    command: 'open whatsapp',
    reply: 'Opening WhatsApp.',
    intent: 'open_app',
    actionSummary: 'Launch WhatsApp protocol',
    windowsUseTask: 'open whatsapp',
    source: 'text',
  });

  const combined = appendHistoryEntry([first], second, 2);
  assert.equal(combined[0].id, '2');
  assert.equal(combined.length, 2);

  const third = createHistoryEntry({
    id: '3',
    rawTranscript: 'Jarvis hi',
    command: 'hi',
    reply: 'Hello!',
    intent: 'conversation',
    actionSummary: 'Respond briefly',
    windowsUseTask: 'say hi',
    source: 'text',
  });

  const capped = appendHistoryEntry(combined, third, 2);
  assert.equal(capped.length, 2);
  assert.equal(capped[0].id, '3');
  assert.equal(capped[1].id, '2');
});

test('filters history by search text and intent', () => {
  const entries = [
    createHistoryEntry({
      id: 'a',
      rawTranscript: 'Jarvis search hindi songs',
      command: 'search hindi songs',
      reply: 'Searching Hindi songs on YouTube.',
      intent: 'web_search',
      actionSummary: 'Search YouTube for hindi songs',
      windowsUseTask: 'search hindi songs in youtube',
      source: 'voice',
    }),
    createHistoryEntry({
      id: 'b',
      rawTranscript: 'Jarvis open whatsapp',
      command: 'open whatsapp',
      reply: 'WhatsApp is open.',
      intent: 'open_app',
      actionSummary: 'Launch WhatsApp desktop app',
      windowsUseTask: 'open whatsapp',
      source: 'voice',
    }),
  ];

  assert.equal(filterHistory(entries, 'hindi', 'all').length, 1);
  assert.equal(filterHistory(entries, '', 'open_app').length, 1);
  assert.equal(filterHistory(entries, 'whatsapp', 'web_search').length, 0);
});

test('handles corrupted localStorage values gracefully', () => {
  assert.deepEqual(parseStoredHistory('{not-json'), []);
  assert.deepEqual(parseStoredHistory('{"a":1}'), []);
  assert.deepEqual(parseStoredSettings('{bad'), DEFAULT_SETTINGS);
});
