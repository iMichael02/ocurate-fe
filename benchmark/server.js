// Where the benchmark pages send their data: a local server from the service repo
// (docs/gaze-benchmark.md there, "HTTP contract"). No DOM, so it is unit tested.
//
// Recordings hold face landmarks, so only a server on this computer is accepted.

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/**
 * The server's base URL: `?server=` from the page's query, or localhost on `defaultPort`.
 * Returns null when `?server=` is not a plain http address on this computer.
 * @param {string} search the page's `location.search`
 * @param {number} defaultPort
 * @returns {string | null}
 */
export function serverUrl(search, defaultPort) {
  const given = new URLSearchParams(search).get("server");
  if (given === null) return `http://localhost:${defaultPort}`;

  let url;
  try { url = new URL(given); } catch { return null; }
  const plain = url.protocol === "http:" && !url.username && !url.password;
  return plain && LOCAL_HOSTS.includes(url.hostname) ? url.origin : null;
}
