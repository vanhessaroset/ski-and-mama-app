export type SpeechStatus = {
  speaking: boolean
  phrase: string | null
  available: boolean
  hint: string | null
}

type SpeakOptions = {
  rate?: number
  enabled?: boolean
  onEnd?: () => void
}

type Listener = (status: SpeechStatus) => void

const listeners = new Set<Listener>()

let voices: SpeechSynthesisVoice[] = []
let voicesReady = false
let currentUtterance: SpeechSynthesisUtterance | null = null
let speakTimer: number | null = null
let generation = 0
let status: SpeechStatus = {
  speaking: false,
  phrase: null,
  available: typeof window !== 'undefined' ? Boolean(window.speechSynthesis) : false,
  hint: null,
}

function emit(): void {
  for (const listener of listeners) listener(status)
}

function setStatus(patch: Partial<SpeechStatus>): void {
  status = { ...status, ...patch }
  emit()
}

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  return window.speechSynthesis
}

function refreshVoices(): void {
  const engine = synth()
  if (!engine) return
  voices = engine.getVoices()
  if (voices.length > 0) voicesReady = true
}

function pickEnglishVoice(): SpeechSynthesisVoice | undefined {
  refreshVoices()
  return (
    voices.find((voice) => voice.lang === 'en-US' && /female|samantha|karen|moira|google us english/i.test(voice.name)) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('en-us')) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('en')) ??
    voices.find((voice) => voice.default) ??
    voices[0]
  )
}

function clearSpeakTimer(): void {
  if (speakTimer !== null) {
    window.clearTimeout(speakTimer)
    speakTimer = null
  }
}

function unavailableHint(): string {
  return 'This browser cannot read words aloud. Check that the device is not muted, then tap the speaker again.'
}

export function getSpeechStatus(): SpeechStatus {
  return status
}

export function subscribeSpeech(listener: Listener): () => void {
  listeners.add(listener)
  listener(status)
  return () => {
    listeners.delete(listener)
  }
}

export function prepareSpeech(): void {
  const engine = synth()
  if (!engine) {
    setStatus({ available: false, hint: unavailableHint() })
    return
  }
  refreshVoices()
  if (voicesReady) return
  engine.addEventListener('voiceschanged', () => {
    refreshVoices()
  })
}

export function unlockSpeech(): void {
  const engine = synth()
  if (!engine) {
    setStatus({ available: false })
    return
  }
  refreshVoices()
  if (engine.paused) engine.resume()
}

function speakNow(text: string, rate: number, token: number, onEnd?: () => void): void {
  const engine = synth()
  if (!engine || token !== generation) return

  const utterance = new SpeechSynthesisUtterance(text)
  const voice = pickEnglishVoice()
  utterance.rate = rate
  utterance.pitch = 1.05
  utterance.volume = 1
  if (voice) {
    utterance.voice = voice
    utterance.lang = voice.lang
  } else {
    utterance.lang = 'en-US'
  }

  currentUtterance = utterance
  setStatus({ speaking: true, phrase: text, available: true, hint: null })

  utterance.onstart = () => {
    if (token !== generation) return
    setStatus({ speaking: true, phrase: text, hint: null })
  }

  utterance.onend = () => {
    if (token !== generation) return
    currentUtterance = null
    setStatus({ speaking: false, phrase: null })
    onEnd?.()
  }

  utterance.onerror = (event) => {
    if (token !== generation) return
    currentUtterance = null
    const error = event.error
    if (error === 'interrupted' || error === 'canceled') {
      setStatus({ speaking: false, phrase: null })
      return
    }
    setStatus({
      speaking: false,
      phrase: null,
      hint: unavailableHint(),
    })
    onEnd?.()
  }

  if (engine.paused) engine.resume()
  engine.speak(utterance)

  window.setTimeout(() => {
    if (token !== generation) return
    if (!engine.speaking && !engine.pending && status.speaking && status.phrase === text) {
      setStatus({
        speaking: false,
        phrase: null,
        hint: voices.length === 0 ? unavailableHint() : status.hint,
      })
      onEnd?.()
    }
  }, 700)
}

export function speak(text: string, options?: SpeakOptions): void {
  if (options?.enabled === false) return
  const phrase = text.trim()
  if (!phrase) return

  const engine = synth()
  if (!engine) {
    setStatus({ available: false, speaking: false, phrase: null, hint: unavailableHint() })
    return
  }

  unlockSpeech()
  clearSpeakTimer()
  const token = ++generation
  const rate = options?.rate ?? 0.86
  const needsGap = engine.speaking || engine.pending || Boolean(currentUtterance)

  const start = () => speakNow(phrase, rate, token, options?.onEnd)

  if (needsGap) {
    engine.cancel()
    currentUtterance = null
    speakTimer = window.setTimeout(() => {
      speakTimer = null
      start()
    }, 80)
    return
  }

  start()
}

export function stopSpeech(): void {
  const engine = synth()
  generation += 1
  clearSpeakTimer()
  currentUtterance = null
  if (engine) engine.cancel()
  setStatus({ speaking: false, phrase: null })
}
