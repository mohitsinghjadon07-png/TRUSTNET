let runtimePromise;
const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

function loadRuntimeScript() {
  if (window.loadPyodide) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-pyodide="true"]');
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load the Python runtime from jsDelivr.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = `${PYODIDE_BASE}pyodide.js`;
    script.async = true;
    script.dataset.pyodide = "true";
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error("Could not load the Python runtime. Check your internet connection or CDN access.")); };
    document.head.appendChild(script);
  });
}

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      await loadRuntimeScript();
      return window.loadPyodide({ indexURL: PYODIDE_BASE });
    })().catch((error) => {
      runtimePromise = null;
      throw error;
    });
  }
  return runtimePromise;
}

export async function analyzeWithPython(events, settings = {}) {
  const runtime = await getRuntime();
  const response = await fetch(`${import.meta.env.BASE_URL}python/detector.py`);
  if (!response.ok) throw new Error(`Could not load Python detector (${response.status}).`);
  const pythonSource = await response.text();
  await runtime.runPythonAsync(pythonSource);
  runtime.globals.set("payload_json", JSON.stringify({
    events,
    expected_start: settings.expectedStart ?? 6,
    expected_end: settings.expectedEnd ?? 22,
    failed_threshold: settings.failedThreshold ?? 5
  }));
  const output = await runtime.runPythonAsync("analyze_events(payload_json)");
  return JSON.parse(output);
}
