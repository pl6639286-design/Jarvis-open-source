import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { IslandSettings } from '../types';
import { JARVIS_BRIDGE_PYTHON, JARVIS_DESKTOP_PYTHON, JARVIS_ENV_EXAMPLE } from '../utils/pythonBridge';
import { isValidLocalBridgeUrl } from '../utils/wakeWord';

interface BridgePanelProps {
  settings: IslandSettings;
  onUpdateSettings: (patch: Partial<IslandSettings>) => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function BridgePanel({ settings, onUpdateSettings }: BridgePanelProps) {
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [testState, setTestState] = useState<'idle' | 'checking' | 'ok' | 'offline'>('idle');

  const urlValid = isValidLocalBridgeUrl(settings.bridgeUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JARVIS_DESKTOP_PYTHON);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePingBridge = async () => {
    if (!urlValid) return;
    setTestState('checking');
    try {
      const healthUrl = settings.bridgeUrl.replace(/\/run\/?$/, '/health');
      const res = await fetch(healthUrl, { method: 'GET' });
      setTestState(res.ok ? 'ok' : 'offline');
    } catch {
      setTestState('offline');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium text-[#E8F7FF]">Run Directly in VS Code (v27.5 — Headroom Context Optimizer + Task Observer Server)</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#E8F7FF]/70">
            Download <span className="font-mono text-[#4BD6FF]">jarvis_desktop.py</span> v27.5: adds <span className="font-mono text-[#4BD6FF]">HeadroomEngine</span> (JSON crusher, log dedup, rolling turn compaction &amp; reversible CCR cache <span className="font-mono text-[#4BD6FF]">hr:&lt;hash&gt;</span> before LLM calls) plus a localhost <span className="font-mono text-[#4BD6FF]">Task Observer</span> HTTP server (<span className="font-mono text-[#4BD6FF]">http://127.0.0.1:8788</span>) with live task steps, history, queue, cursor coords, Headroom Lab &amp; system gauges — plus all v27.4 tracker, Notepad &amp; VS Code fixes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadTextFile('jarvis_desktop.py', JARVIS_DESKTOP_PYTHON)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 transition-colors hover:bg-white cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-zinc-300">Run in your pc_agent VS Code terminal:</p>
        <pre className="overflow-x-auto rounded-lg bg-white/[0.04] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-zinc-300">
{`C:\\jvenv\\Scripts\\python.exe C:\\Users\\NISHANANDANI\\Downloads\\pc_agent\\jarvis_desktop.py`}
        </pre>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy desktop script'}
        </button>
        <button
          type="button"
          onClick={() => downloadTextFile('.env.example', JARVIS_ENV_EXAMPLE)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 cursor-pointer"
        >
          .env template
        </button>
        <button
          type="button"
          onClick={() => downloadTextFile('jarvis_bridge.py', JARVIS_BRIDGE_PYTHON)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 cursor-pointer"
        >
          Web bridge script
        </button>
        <button
          type="button"
          onClick={() => setShowCode((prev) => !prev)}
          className="whitespace-nowrap px-2 py-2 text-xs text-zinc-400 transition-colors hover:text-zinc-200 cursor-pointer"
        >
          {showCode ? 'Hide code' : 'Preview code'}
        </button>
      </div>

      {showCode && (
        <pre className="max-h-56 overflow-auto rounded-lg border border-white/8 bg-[#0B0B0D] p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
          {JARVIS_DESKTOP_PYTHON}
        </pre>
      )}

      <div className="border-t border-white/8 pt-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="bridge-url-input" className="block text-xs text-zinc-400">
            Optional web-to-PC bridge (127.0.0.1 only)
          </label>
          <button
            type="button"
            onClick={() => onUpdateSettings({ bridgeEnabled: !settings.bridgeEnabled })}
            aria-pressed={settings.bridgeEnabled}
            className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              settings.bridgeEnabled
                ? 'bg-zinc-100 text-zinc-950'
                : 'bg-white/8 text-zinc-300 hover:bg-white/14'
            }`}
          >
            {settings.bridgeEnabled ? 'Bridge On' : 'Bridge Off'}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="bridge-url-input"
            type="url"
            value={settings.bridgeUrl}
            onChange={(e) => {
              onUpdateSettings({ bridgeUrl: e.target.value });
              setTestState('idle');
            }}
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-mono text-xs text-zinc-100 outline-none focus:border-white/30"
          />
          <button
            type="button"
            onClick={handlePingBridge}
            disabled={!urlValid || testState === 'checking'}
            className="shrink-0 whitespace-nowrap rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            {testState === 'checking' ? 'Checking...' : 'Check'}
          </button>
        </div>
        {!urlValid && (
          <p className="text-xs text-amber-400">
            Enter a local http://127.0.0.1 or http://localhost URL.
          </p>
        )}
        {testState === 'ok' && (
          <p className="text-xs text-emerald-400">Local bridge is reachable and ready.</p>
        )}
        {testState === 'offline' && (
          <p className="text-xs text-zinc-400">
            Bridge is not running. Use jarvis_desktop.py above if you prefer no bridge at all.
          </p>
        )}
      </div>
    </div>
  );
}
