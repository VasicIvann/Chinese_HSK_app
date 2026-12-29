/**
 * One take of the microphone. Starts when the learner presses the button, ends by itself after
 * they stop talking. The sound stays in memory on the device; the microphone is released at the
 * end of every take.
 */

import { resample, SAMPLE_RATE } from "@/lib/pronunciation/pitch";

export type MicError = "unsupported" | "denied" | "missing" | "busy";

export type Take = {
  /** Ends the take now (what was said so far is kept). */
  stop: () => void;
  cancel: () => void;
  /** The recording at 16 kHz, or null when cancelled. */
  done: Promise<Float32Array | null>;
};

type Options = {
  maxMs?: number;
  /** Silence that ends the take, once something was said. */
  silenceMs?: number;
  /** Called about ten times a second with the loudness (0..1) and what was recorded so far. */
  onProgress?: (level: number, samples: () => Float32Array) => void;
};

const WORKLET = `class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) this.port.postMessage(channel.slice(0));
    return true;
  }
}
registerProcessor("hsk-tap", Tap);`;

export function micSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window !== "undefined" &&
    typeof window.AudioContext === "function"
  );
}

function micError(error: unknown): MicError {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  return "busy";
}

function join(chunks: Float32Array[]): Float32Array {
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

/** Decides when the learner has finished, from the loudness of each block. */
export class EndOfSpeech {
  private floor = 0.004;
  private spokenMs = 0;
  private silentMs = 0;
  constructor(private readonly silenceMs: number) {}

  /** `rms` of a block lasting `ms`. True once speech was heard and then stopped. */
  push(rms: number, ms: number): boolean {
    const threshold = Math.max(0.012, this.floor * 3.2);
    if (rms > threshold) {
      this.spokenMs += ms;
      this.silentMs = 0;
    } else {
      // The room's own noise, followed slowly.
      this.floor += (rms - this.floor) * Math.min(1, ms / 400);
      this.silentMs += ms;
      if (this.spokenMs < 80) this.spokenMs = 0; // a click, not a voice
    }
    return this.spokenMs >= 120 && this.silentMs >= this.silenceMs;
  }
}

/** Resolves once the microphone is really listening. Rejects with a MicError. */
export async function startTake({ maxMs = 5000, silenceMs = 750, onProgress }: Options = {}): Promise<Take> {
  if (!micSupported()) throw "unsupported" satisfies MicError;
  // Created inside the click, as Safari asks.
  const context = new AudioContext();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    void context.close();
    throw micError(error);
  }
  const chunks: Float32Array[] = [];
  let finish!: (samples: Float32Array | null) => void;
  const done = new Promise<Float32Array | null>((resolve) => (finish = resolve));
  let over = false;
  let lastReport = 0;
  let recorded = 0;
  const end = new EndOfSpeech(silenceMs);
  const samples = () => resample(join(chunks), context.sampleRate, SAMPLE_RATE);

  const close = (keep: boolean) => {
    if (over) return;
    over = true;
    window.clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    const result = keep ? samples() : null;
    void context.close().catch(() => undefined);
    finish(result);
  };
  const timer = window.setTimeout(() => close(true), maxMs);

  let pending: Float32Array[] = [];
  let pendingLength = 0;
  const receive = (block: Float32Array) => {
    if (over) return;
    chunks.push(block);
    pending.push(block);
    pendingLength += block.length;
    recorded += block.length;
    const ms = (pendingLength / context.sampleRate) * 1000;
    if (ms < 30) return;
    let sum = 0;
    for (const p of pending) for (const v of p) sum += v * v;
    const rms = Math.sqrt(sum / pendingLength);
    pending = [];
    pendingLength = 0;
    const now = (recorded / context.sampleRate) * 1000;
    if (now - lastReport > 90) {
      lastReport = now;
      onProgress?.(Math.min(1, rms * 7), samples);
    }
    if (end.push(rms, ms)) close(true);
  };

  try {
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    if (context.audioWorklet) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
      await context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const tap = new AudioWorkletNode(context, "hsk-tap");
      tap.port.onmessage = (event: MessageEvent<Float32Array>) => receive(event.data);
      source.connect(tap);
      // Some browsers only run nodes that reach the output: connected through a mute.
      const mute = context.createGain();
      mute.gain.value = 0;
      tap.connect(mute).connect(context.destination);
    } else {
      const tap = context.createScriptProcessor(2048, 1, 1);
      tap.onaudioprocess = (event) => receive(event.inputBuffer.getChannelData(0).slice(0));
      source.connect(tap);
      tap.connect(context.destination);
    }
  } catch {
    close(false);
    throw "busy" satisfies MicError;
  }
  return { stop: () => close(true), cancel: () => close(false), done };
}

/** Plays a recording back. Returns a function that stops it. */
export function playSamples(samples: Float32Array, onEnd?: () => void): () => void {
  const context = new AudioContext();
  const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? Math.min(8, 0.85 / peak) : 1;
  buffer.copyToChannel(new Float32Array(samples.map((v) => v * gain)), 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => {
    onEnd?.();
    void context.close().catch(() => undefined);
  };
  void context.resume();
  source.start();
  return () => {
    try {
      source.stop();
    } catch {
      // already over
    }
  };
}
