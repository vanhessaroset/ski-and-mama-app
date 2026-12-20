import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_ROUTINES } from '../data/routines'
import { completionKey, loadState, newItemId, saveState } from '../lib/storage'
import { prepareSpeech, speak } from '../lib/speech'
import type { AppState, DayName, HowToId, PresetId, TherapyNotes } from '../types'

type Store = {
  state: AppState
  mamaEdit: boolean
  setMamaEdit: (value: boolean) => void
  setDay: (day: DayName) => void
  setPreset: (preset: PresetId) => void
  toggleSound: () => void
  speakText: (text: string, rate?: number) => void
  praise: () => void
  completedIds: string[]
  toggleCard: (id: string) => void
  resetDay: () => void
  moveCard: (id: string, direction: -1 | 1) => void
  removeCard: (id: string) => void
  addCard: (key: string) => void
  resetRoutine: () => void
  toggleHowTo: (guide: HowToId, index: number) => void
  resetHowTo: (guide: HowToId) => void
  setTargetWord: (index: number, word: string) => void
  addStar: (id: string) => void
  toggleExercise: (id: string) => void
  setNotes: (patch: Partial<TherapyNotes>) => void
}

const AppStateContext = createContext<Store | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [mamaEdit, setMamaEdit] = useState(false)

  useEffect(() => {
    prepareSpeech()
  }, [])

  useEffect(() => {
    saveState(state)
  }, [state])

  const speakText = useCallback(
    (text: string, rate = 0.86) => {
      speak(text, { rate, enabled: state.soundOn })
    },
    [state.soundOn],
  )

  const praise = useCallback(() => {
    speak('Good job, Ski!', { rate: 0.9, enabled: state.soundOn })
  }, [state.soundOn])

  const value = useMemo<Store>(
    () => ({
      state,
      mamaEdit,
      setMamaEdit,
      setDay: (day) => setState((current) => ({ ...current, selectedDay: day })),
      setPreset: (preset) => setState((current) => ({ ...current, preset })),
      toggleSound: () => setState((current) => ({ ...current, soundOn: !current.soundOn })),
      speakText,
      praise,
      completedIds: state.completed[completionKey(state.selectedDay, state.preset)] ?? [],
      toggleCard: (id) =>
        setState((current) => {
          const key = completionKey(current.selectedDay, current.preset)
          const existing = current.completed[key] ?? []
          const next = existing.includes(id) ? existing.filter((item) => item !== id) : [...existing, id]
          return { ...current, completed: { ...current.completed, [key]: next } }
        }),
      resetDay: () =>
        setState((current) => {
          const key = completionKey(current.selectedDay, current.preset)
          return { ...current, completed: { ...current.completed, [key]: [] } }
        }),
      moveCard: (id, direction) =>
        setState((current) => {
          const list = [...current.routines[current.preset]]
          const index = list.findIndex((item) => item.id === id)
          const nextIndex = index + direction
          if (index < 0 || nextIndex < 0 || nextIndex >= list.length) return current
          const swap = list[index]
          const other = list[nextIndex]
          if (!swap || !other) return current
          list[index] = other
          list[nextIndex] = swap
          return { ...current, routines: { ...current.routines, [current.preset]: list } }
        }),
      removeCard: (id) =>
        setState((current) => ({
          ...current,
          routines: {
            ...current.routines,
            [current.preset]: current.routines[current.preset].filter((item) => item.id !== id),
          },
        })),
      addCard: (key) =>
        setState((current) => ({
          ...current,
          routines: {
            ...current.routines,
            [current.preset]: [...current.routines[current.preset], { id: newItemId(key), key }],
          },
        })),
      resetRoutine: () =>
        setState((current) => ({
          ...current,
          routines: {
            ...current.routines,
            [current.preset]: DEFAULT_ROUTINES[current.preset].map((item) => ({ ...item })),
          },
        })),
      toggleHowTo: (guide, index) =>
        setState((current) => {
          const next = [...current.howToDone[guide]]
          next[index] = !next[index]
          return { ...current, howToDone: { ...current.howToDone, [guide]: next } }
        }),
      resetHowTo: (guide) =>
        setState((current) => ({
          ...current,
          howToDone: {
            ...current.howToDone,
            [guide]: Array(current.howToDone[guide].length).fill(false),
          },
        })),
      setTargetWord: (index, word) =>
        setState((current) => {
          const next = [...current.targetWords]
          while (next.length < 5) next.push('')
          next[index] = word
          return { ...current, targetWords: next.slice(0, 5) }
        }),
      addStar: (id) =>
        setState((current) => ({
          ...current,
          practicedStars: {
            ...current.practicedStars,
            [id]: (current.practicedStars[id] ?? 0) + 1,
          },
        })),
      toggleExercise: (id) =>
        setState((current) => {
          const existing = current.exerciseChecks[current.selectedDay] ?? []
          const next = existing.includes(id) ? existing.filter((item) => item !== id) : [...existing, id]
          return {
            ...current,
            exerciseChecks: { ...current.exerciseChecks, [current.selectedDay]: next },
          }
        }),
      setNotes: (patch) =>
        setState((current) => ({
          ...current,
          therapyNotes: { ...current.therapyNotes, ...patch },
        })),
    }),
    [mamaEdit, praise, speakText, state],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): Store {
  const store = useContext(AppStateContext)
  if (!store) throw new Error('useAppState must be used inside AppStateProvider')
  return store
}
