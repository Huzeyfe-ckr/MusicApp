"use client";

import { useCallback, useEffect, useRef } from "react";

const NEEDLE_DELAY_MS = 800; // le temps que le bras arrive sur le disque
const STOP_DELAY_MS = 450; // entre deux morceaux, YouTube s'arrête un instant : ce n'est pas un arrêt
const CRACKLE_S = 5;

type Kit = { ctx: AudioContext; out: GainNode; crackle: AudioBuffer; noise: AudioBuffer };

function createKit(): Kit {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.connect(ctx.destination);
  const fill = (seconds: number, write: (data: Float32Array, rate: number) => void) => {
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
    write(buffer.getChannelData(0), ctx.sampleRate);
    return buffer;
  };
  return {
    ctx,
    out,
    noise: fill(0.2, (data) => data.forEach((_, i) => (data[i] = Math.random() * 2 - 1))),
    // Un souffle très léger, et des poussières qui claquent de moins en moins.
    crackle: fill(CRACKLE_S, (data, rate) => {
      let soft = 0;
      for (let i = 0; i < data.length; i++) {
        const fade = (1 - i / data.length) ** 1.6;
        soft += (Math.random() * 2 - 1 - soft) * 0.18;
        data[i] += soft * 0.05 * fade;
        if (Math.random() < (13 / rate) * fade) {
          const size = 0.12 + 0.6 * Math.random() ** 4;
          const length = rate * (0.0006 + Math.random() * 0.0016);
          for (let j = 0; j < length * 4 && i + j < data.length; j++) {
            data[i + j] += size * fade * Math.exp(-j / length) * (Math.random() * 2 - 1);
          }
        }
      }
    }),
  };
}

function burst({ ctx, out, noise }: Kit, at: number, frequency: number, gain: number, length: number) {
  const source = new AudioBufferSourceNode(ctx, { buffer: noise });
  const filter = new BiquadFilterNode(ctx, { type: "bandpass", frequency, Q: 1.2 });
  const level = new GainNode(ctx, { gain });
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(level).connect(out);
  source.start(at);
  source.stop(at + length);
}

function needleDown(kit: Kit) {
  const { ctx, out } = kit;
  const at = ctx.currentTime + 0.01;
  const thud = new OscillatorNode(ctx, { frequency: 105 });
  const level = new GainNode(ctx, { gain: 0.5 });
  thud.frequency.exponentialRampToValueAtTime(46, at + 0.12);
  level.gain.setValueAtTime(0.5, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  thud.connect(level).connect(out);
  thud.start(at);
  thud.stop(at + 0.23);
  burst(kit, at, 1700, 0.3, 0.03);

  const dust = new AudioBufferSourceNode(ctx, { buffer: kit.crackle });
  const dustLevel = new GainNode(ctx, { gain: 0.35 });
  dust.connect(dustLevel).connect(out);
  dust.start(at + 0.05);
  return () => dustLevel.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
}

function stopClick(kit: Kit) {
  const at = kit.ctx.currentTime + 0.01;
  burst(kit, at, 2600, 0.45, 0.02);
  burst(kit, at + 0.07, 1300, 0.6, 0.035);
}

/** Bruits de la platine, fabriqués dans le navigateur. La musique de YouTube n'est pas modifiée. */
export function useSounds({ enabled, playing, trackId, volume }: {
  enabled: boolean; playing: boolean; trackId?: string; volume: number;
}) {
  const kitRef = useRef<Kit | null>(null);
  const stopDust = useRef<(() => void) | null>(null);
  const heard = useRef<string | null>(null); // morceau dont le bras est posé
  const live = useRef({ enabled, volume, trackId });
  useEffect(() => {
    live.current = { enabled, volume, trackId };
    if (kitRef.current) kitRef.current.out.gain.value = enabled ? volume / 100 : 0;
  });

  const run = useCallback(async (sound: (kit: Kit) => void) => {
    if (!live.current.enabled) return;
    const kit = (kitRef.current ??= createKit());
    kit.out.gain.value = live.current.volume / 100;
    // Refusé tant que la page n'a reçu aucun clic : dans ce cas, on se passe du bruit.
    if (kit.ctx.state !== "running") await Promise.race([kit.ctx.resume(), new Promise((r) => setTimeout(r, 200))]);
    if (kit.ctx.state === "running") sound(kit);
  }, []);

  const needle = useCallback(() => run((kit) => {
    stopDust.current?.();
    stopDust.current = needleDown(kit);
  }), [run]);

  useEffect(() => {
    if (!trackId) return;
    if (playing) {
      if (heard.current === trackId) return;
      const timer = setTimeout(() => {
        heard.current = trackId;
        void needle();
      }, NEEDLE_DELAY_MS);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      if (heard.current !== trackId) return;
      heard.current = null;
      stopDust.current?.();
      void run(stopClick);
    }, STOP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [playing, trackId, needle, run]);

  useEffect(() => () => void kitRef.current?.ctx.close(), []);
  return { needle };
}
