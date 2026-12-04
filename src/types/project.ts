import type { AspectRatio, AudioSettings, TransitionSettings, VideoClip } from './video'
import type { FilterSettings } from './filter'
import type { TextItem } from './text'

export interface EffectSettings {
  glitch: boolean
  grain: boolean
  lensDistortion: boolean
  glow: boolean
  speed: number // 0.5 to 2.0
}

export interface ProjectState {
  id: string
  name: string
  aspectRatio: AspectRatio
  aiDuration?: 10 | 8 | 6
  duration: number // 16s (10+6), 14s (8+6), or 12s (6+6)
  aiVideo: VideoClip | null
  userVideo: VideoClip | null
  filters: FilterSettings
  texts: TextItem[]
  effects: EffectSettings
  audio: AudioSettings
  transition: TransitionSettings
  createdAt: number
  updatedAt: number
}
