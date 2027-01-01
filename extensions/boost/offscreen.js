// Lives as long as any tab is boosted.
const LEVELS = [2, 3, 5];
const MAKEUP = 1.217; // gain DynamicsCompressorNode adds by itself with these settings
const tabs = new Map(); // tab id -> { step, gain, track, context }

function release(id) {
  const { track, context } = tabs.get(id);
  track.stop();
  context.close();
  tabs.delete(id);
}

async function start(id, stream) {
  const tab = { step: 0 };
  tabs.set(id, tab);
  try {
    const media = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: stream } },
    });
    const context = new AudioContext();
    const gain = new GainNode(context, { gain: LEVELS[0] / MAKEUP });
    // Limiter: only acts on peaks, to keep them from distorting.
    const limiter = new DynamicsCompressorNode(context, { threshold: -3, knee: 0, ratio: 20 });
    context.createMediaStreamSource(media).connect(gain).connect(limiter).connect(context.destination);

    const [track] = media.getTracks();
    Object.assign(tab, { gain, track, context });
    track.onended = () => { // tab closed
      release(id);
      if (!tabs.size) close();
    };
    return { level: LEVELS[0] };
  } catch {
    tabs.delete(id);
    return { idle: !tabs.size };
  }
}

// Next level; after the last one the tab is released and gets its original audio back.
function next(id) {
  const tab = tabs.get(id);
  const level = LEVELS[++tab.step];
  if (!level) {
    release(id);
    return { level: 1, idle: !tabs.size };
  }
  // Short ramp, so the change doesn't click.
  tab.gain.gain.setTargetAtTime(level / MAKEUP, tab.context.currentTime, 0.01);
  return { level };
}

chrome.runtime.onMessage.addListener((msg, _, reply) => {
  if (msg.stream) {
    start(msg.id, msg.stream).then(reply);
    return true;
  }
  const tab = tabs.get(msg.id);
  reply(tab?.gain && (msg.next ? next(msg.id) : { level: LEVELS[tab.step] }));
});
