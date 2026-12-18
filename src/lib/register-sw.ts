// The only place the offline service worker is registered. It never registers in
// development, inside an iframe, or on Lovable preview hosts, and removes itself there.
const SW_URL = "/sw.js";

function isPreviewHost(host: string): boolean {
  const first = host.split(".")[0] ?? "";
  const lovableDomain =
    host.endsWith(".lovable.app") || host.endsWith(".gpt-eng.com") || host.endsWith(".gptengineer.run");
  if (lovableDomain && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
  if (lovableDomain && /^project--.+-dev$/.test(first)) return true;
  if (host === "lovableproject.com" || host.endsWith(".lovableproject.com")) return true;
  if (host === "lovableproject-dev.com" || host.endsWith(".lovableproject-dev.com")) return true;
  if (host === "beta.lovable.dev" || host.endsWith(".beta.lovable.dev")) return true;
  return false;
}

async function unregisterAppWorkers(): Promise<void> {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    regs
      .filter((r) => {
        const script = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL ?? "";
        return script.endsWith(SW_URL);
      })
      .map((r) => r.unregister()),
  );
}

export async function registerOfflineSupport(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  let inIframe = false;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  const off = new URLSearchParams(window.location.search).get("sw") === "off";

  if (!import.meta.env.PROD || inIframe || isPreviewHost(host) || off) {
    try {
      await unregisterAppWorkers();
    } catch {
      // nothing to clean up
    }
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register(SW_URL);
    await navigator.serviceWorker.ready;
    // Make sure the page that is open right now is available offline next time.
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    const path = window.location.pathname;
    if (!(await cache.match(path))) await cache.add(path);
  } catch {
    // Offline support is optional; the app still works online.
  }
}
