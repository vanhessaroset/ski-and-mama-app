type Props = {
  label: string
  onSpeak: () => void
}

export function SpeakerButton({ label, onSpeak }: Props) {
  return (
    <button
      type="button"
      aria-label={`Hear ${label}`}
      onClick={(event) => {
        event.stopPropagation()
        onSpeak()
      }}
      className="absolute right-2 top-2 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl shadow-md ring-2 ring-[#1F2A44]/10"
    >
      🔊
    </button>
  )
}
