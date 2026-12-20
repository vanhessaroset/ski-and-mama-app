let voicesReady = false

function pickEnglishVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !window.speechSynthesis) return undefined
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((voice) => voice.lang === 'en-US' && /female|samantha|karen|moira|google us english/i.test(voice.name)) ??
    voices.find((voice) => voice.lang.startsWith('en-US')) ??
    voices.find((voice) => voice.lang.startsWith('en'))
  )
}

export function prepareSpeech(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis || voicesReady) return
  window.speechSynthesis.getVoices()
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    voicesReady = true
  })
}

export function speak(text: string, options?: { rate?: number; enabled?: boolean }): void {
  if (options?.enabled === false) return
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-US'
  utterance.rate = options?.rate ?? 0.86
  utterance.pitch = 1.05
  const voice = pickEnglishVoice()
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
}
