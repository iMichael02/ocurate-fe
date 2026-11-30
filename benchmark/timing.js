// Times the app's detect() for REQ-03. Dev tool (see benchmark/browser_timing.py in the service repo).
// Runs at the app's frame cap, alternating frames without and with eye centres. Only numbers leave the page.

import { CONFIG } from "../js/config.js";
import { $ } from "../js/state.js";
import { startCamera, stopCamera, loadLandmarker, detect } from "../js/camera/face-tracker.js";
import { serverUrl } from "./server.js";
import { round, summary } from "./timing-summary.js";

const DEFAULT_PORT = 8766;
const WARMUP_FRAMES = 40;
const SAMPLES_PER_GROUP = 200;
const SERVER = serverUrl(location.search, DEFAULT_PORT);
const say = (t) => { $("status").textContent = t; };

function measure(video) {
  return new Promise((resolve) => {
    const without = [], withCentres = [];
    let tick = 0, noFace = 0, last = 0, frames = 0, first = 0;

    function loop(now) {
      if (without.length >= SAMPLES_PER_GROUP && withCentres.length >= SAMPLES_PER_GROUP) {
        return resolve({ without, withCentres, noFace, frames, seconds: (now - first) / 1000 });
      }
      requestAnimationFrame(loop);
      if (now - last < 1000 / CONFIG.maxFps) return;
      last = now;
      if (!first) first = now;
      frames++;

      const centres = tick % 2 === 1;
      const started = performance.now();
      const frame = detect(video, now, centres);
      const elapsed = performance.now() - started;
      tick++;

      if (!frame) { noFace++; return; }
      if (tick <= WARMUP_FRAMES) return;
      (centres ? withCentres : without).push(elapsed);
      say(`Measuring… ${without.length + withCentres.length} / ${SAMPLES_PER_GROUP * 2}`);
    }
    requestAnimationFrame(loop);
  });
}

async function send(body) {
  try {
    const response = await fetch(`${SERVER}/result`, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return response.ok
      ? "Done. The result was sent to the local server."
      : "Done, but the server did not accept the result. Copy the numbers below.";
  } catch {
    return `Done, but the benchmark server isn't running at ${SERVER}, or it does not allow this page's address `
      + `(${location.origin}). Copy the numbers below, or start "python -m benchmark.browser_timing" in the `
      + "service repo and measure again after a reload.";
  }
}

async function run() {
  $("btn-start").disabled = true;
  const r = await measure($("video"));
  stopCamera();

  const body = {
    without_centres: summary(r.without),
    with_centres: summary(r.withCentres),
    no_face: r.noFace,
    frames: r.frames,
    achieved_fps: round(r.frames / r.seconds),
    user_agent: navigator.userAgent,
    cores: navigator.hardwareConcurrency,
  };
  $("out").textContent = JSON.stringify(body, null, 2);
  say(await send(body));
}

function init() {
  if (!SERVER) { say("?server= must be an http address on localhost."); return; }
  $("btn-camera").addEventListener("click", async () => {
    $("btn-camera").disabled = true;
    try {
      $("video").srcObject = await startCamera();
      say("Loading the face model…");
      await loadLandmarker();
      say("Camera ready. Keep your face in view.");
      $("btn-start").disabled = false;
    } catch {
      say("The camera or the face model could not start (the model loads from the internet).");
      $("btn-camera").disabled = false;
    }
  });
  $("btn-start").addEventListener("click", () => run().catch(() => say("Measurement failed.")));
  $("btn-camera").disabled = false;
}

init();
