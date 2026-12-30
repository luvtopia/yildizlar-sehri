type GameSound = 'click' | 'move' | 'hit' | 'miss' | 'sunk' | 'win' | 'lose' | 'score'

let context: AudioContext | null = null
let muted = false

function getContext() {
  if (typeof window === 'undefined') return null
  context ??= new (window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)()
  if (context.state === 'suspended') void context.resume()
  return context
}

function tone(frequency: number, start: number, duration: number, volume = 0.055, type: OscillatorType = 'square') {
  const ctx = getContext()
  if (!ctx || muted) return
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  const at = ctx.currentTime + start
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, at)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(at)
  oscillator.stop(at + duration + 0.02)
}

export function setGameSoundMuted(value: boolean) {
  muted = value
}

export function playGameSound(sound: GameSound) {
  if (muted) return
  if (sound === 'click') {
    tone(330, 0, 0.045, 0.025)
  } else if (sound === 'move') {
    tone(220, 0, 0.055, 0.025)
  } else if (sound === 'hit') {
    tone(110, 0, 0.09, 0.07, 'sawtooth')
    tone(150, 0.07, 0.12, 0.06, 'square')
  } else if (sound === 'miss') {
    tone(170, 0, 0.12, 0.035, 'triangle')
  } else if (sound === 'sunk') {
    tone(130, 0, 0.12, 0.06, 'triangle')
    tone(98, 0.12, 0.18, 0.06, 'triangle')
  } else if (sound === 'win') {
    tone(392, 0, 0.12, 0.06)
    tone(523, 0.13, 0.12, 0.06)
    tone(659, 0.26, 0.24, 0.07)
  } else if (sound === 'lose') {
    tone(220, 0, 0.16, 0.06, 'triangle')
    tone(165, 0.17, 0.22, 0.055, 'triangle')
  } else if (sound === 'score') {
    tone(440, 0, 0.08, 0.04)
    tone(660, 0.08, 0.12, 0.04)
  }
}
