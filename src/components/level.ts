/** How loud speech should be. Every voice and recording is brought to this. */
const TARGET = 0.13;
const FRAME_S = 0.05;
/** Louder peaks than this are rounded off, so turning a quiet voice up never crackles. */
const KNEE = 0.8;

/** How loud the talking is, leaving out the pauses between words. */
export function speechLevel(samples: Float32Array, rate: number): number {
  const size = Math.max(1, Math.round(rate * FRAME_S));
  const powers: number[] = [];
  for (let at = 0; at + size <= samples.length; at += size) {
    let sum = 0;
    for (let i = at; i < at + size; i++) sum += samples[i] * samples[i];
    powers.push(sum / size);
  }
  const loudest = powers.reduce((most, power) => Math.max(most, power), 0);
  const talking = powers.filter((power) => power > loudest / 100);
  return talking.length ? Math.sqrt(talking.reduce((sum, power) => sum + power, 0) / talking.length) : 0;
}

/** The same speech at our one loudness. */
export function levelled(samples: Float32Array, rate: number): Float32Array {
  const level = speechLevel(samples, rate);
  if (level < 0.001) return samples;
  const gain = Math.min(6, TARGET / level);
  return samples.map((sample) => {
    const value = sample * gain;
    const size = Math.abs(value);
    return size <= KNEE ? value : Math.sign(value) * (KNEE + (1 - KNEE) * Math.tanh((size - KNEE) / (1 - KNEE)));
  });
}
