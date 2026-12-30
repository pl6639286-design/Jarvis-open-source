import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidLocalBridgeUrl,
  normalizeTranscript,
  parseWakeWord,
  sanitizeExternalUrl,
} from './wakeWord';

test('ignores ambient speech without the Jarvis wake word', () => {
  const result = parseWakeWord('open youtube and play hindi songs');
  assert.equal(result.triggered, false);
  assert.equal(result.command, '');
  assert.equal(result.wakeWordMatched, null);
});

test('triggers on English wake word and extracts trailing command', () => {
  const result = parseWakeWord('Jarvis, open YouTube');
  assert.equal(result.triggered, true);
  assert.equal(result.awakeOnly, false);
  assert.equal(result.command, 'open YouTube');
  assert.equal(result.wakeWordMatched?.toLowerCase(), 'jarvis');
});

test('triggers on "hey jarvis" and strips filler punctuation', () => {
  const result = parseWakeWord('Hey Jarvis please search hindi songs on youtube');
  assert.equal(result.triggered, true);
  assert.equal(result.command, 'search hindi songs on youtube');
});

test('triggers on Hindi Devanagari wake word "जार्विस"', () => {
  const result = parseWakeWord('जार्विस व्हाट्सएप खोलो');
  assert.equal(result.triggered, true);
  assert.equal(result.awakeOnly, false);
  assert.equal(result.command, 'व्हाट्सएप खोलो');
});

test('handles bare wake word by setting awakeOnly true', () => {
  const result = parseWakeWord('Jarvis');
  assert.equal(result.triggered, true);
  assert.equal(result.awakeOnly, true);
  assert.equal(result.command, '');
});

test('handles empty or whitespace-only transcript safely', () => {
  const result = parseWakeWord('   ');
  assert.equal(result.triggered, false);
  assert.equal(result.rawTranscript, '');
});

test('normalizes common Hinglish STT misrecognitions accurately', () => {
  assert.equal(
    normalizeTranscript('drop API free tier ko chhodkar Sabhi type band'),
    'Groq API free tier ko chhodkar sabhi tab band',
  );
  assert.equal(normalizeTranscript('laptop ko slip kar dena'), 'laptop ko sleep kar dena');
  assert.equal(normalizeTranscript('24 Studio ko cut kar de'), 'OBS Studio ko cut kar de');
  assert.equal(normalizeTranscript('add skip aur quality Lo'), 'ad skip aur quality low');
  assert.equal(normalizeTranscript('cloud setup delete karo'), 'Claude Setup delete karo');
  assert.equal(normalizeTranscript('Katar sanatani open karo'), 'Kattar Sanatani open karo');
});

test('sanitizes external URLs and rejects unsafe schemes', () => {
  assert.equal(sanitizeExternalUrl('https://www.youtube.com'), 'https://www.youtube.com/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeExternalUrl('data:text/html,hi'), undefined);
});

test('restricts local bridge URLs to loopback HTTP/HTTPS endpoints', () => {
  assert.equal(isValidLocalBridgeUrl('http://127.0.0.1:8765/run'), true);
  assert.equal(isValidLocalBridgeUrl('http://localhost:8765/run'), true);
  assert.equal(isValidLocalBridgeUrl('https://evil.example.com/run'), false);
  assert.equal(isValidLocalBridgeUrl('file:///etc/passwd'), false);
});
