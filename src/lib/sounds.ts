type AudioContextCtor = typeof AudioContext

let audioContext: AudioContext | null = null
let unlocked = false

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = (window.AudioContext ||
    (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext) as
    | AudioContextCtor
    | undefined
  if (!Ctor) return null
  if (!audioContext) audioContext = new Ctor()
  return audioContext
}

function playSilentUnlock(ctx: AudioContext): void {
  const buffer = ctx.createBuffer(1, 1, 22050)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start(0)
}

export function unlockAudio(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
  if (!unlocked) {
    try {
      playSilentUnlock(ctx)
      unlocked = true
    } catch {
      unlocked = false
    }
  }
}

function tone(
  ctx: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  peak = 0.18,
  type: OscillatorType = 'triangle',
): void {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.03)
}

export function playDoneChime(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  unlockAudio()
  const start = ctx.currentTime + 0.01
  tone(ctx, 523.25, start, 0.16, 0.16)
  tone(ctx, 659.25, start + 0.12, 0.18, 0.16)
  tone(ctx, 783.99, start + 0.24, 0.28, 0.18)
}

export function playCelebrationChime(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  unlockAudio()
  const start = ctx.currentTime + 0.01
  tone(ctx, 523.25, start, 0.14, 0.15)
  tone(ctx, 659.25, start + 0.1, 0.14, 0.15)
  tone(ctx, 783.99, start + 0.2, 0.16, 0.16)
  tone(ctx, 1046.5, start + 0.32, 0.34, 0.18, 'sine')
  tone(ctx, 1318.51, start + 0.4, 0.28, 0.1, 'sine')
}
