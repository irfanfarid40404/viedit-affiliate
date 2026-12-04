import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useProjectStore } from './projectStore'

export const useVideoStore = defineStore('video', () => {
  const projectStore = useProjectStore()
  const currentTime = ref<number>(0) // 0 to projectStore.duration
  const isPlaying = ref<boolean>(false)
  const masterVolume = ref<number>(1) // 0 to 1
  const isMuted = ref<boolean>(false)
  const isFullscreen = ref<boolean>(false)
  const playbackSpeed = ref<number>(1.0)
  const isLooping = ref<boolean>(true)

  let animationFrameId: number | null = null
  let lastTimestamp: number | null = null

  // Active clip segment: 0-aiDuration is 'ai', aiDuration-duration is 'user'
  const activeSegment = computed<'ai' | 'user'>(() => {
    return currentTime.value < projectStore.aiDuration ? 'ai' : 'user'
  })

  // Offset inside current segment for video element
  const segmentCurrentTime = computed<number>(() => {
    if (currentTime.value < projectStore.aiDuration) {
      return currentTime.value
    }
    return currentTime.value - projectStore.aiDuration
  })

  function play() {
    if (isPlaying.value) return
    isPlaying.value = true
    lastTimestamp = performance.now()
    tick()
  }

  function pause() {
    isPlaying.value = false
    lastTimestamp = null
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
  }

  function togglePlay() {
    if (isPlaying.value) {
      pause()
    } else {
      if (currentTime.value >= projectStore.duration) {
        currentTime.value = 0
      }
      play()
    }
  }

  function seek(time: number) {
    const clamped = Math.max(0, Math.min(projectStore.duration, time))
    currentTime.value = Number(clamped.toFixed(3))
  }

  function step(seconds: number) {
    seek(currentTime.value + seconds)
  }

  function tick() {
    if (!isPlaying.value) return

    const now = performance.now()
    if (lastTimestamp !== null) {
      const delta = (now - lastTimestamp) / 1000
      let nextTime = currentTime.value + delta * playbackSpeed.value
      const totalDur = projectStore.duration
      if (nextTime >= totalDur) {
        if (isLooping.value) {
          nextTime = 0
        } else {
          nextTime = totalDur
          pause()
          currentTime.value = nextTime
          return
        }
      }
      currentTime.value = Number(nextTime.toFixed(3))
    }
    lastTimestamp = now
    animationFrameId = requestAnimationFrame(tick)
  }

  function setVolume(val: number) {
    masterVolume.value = Math.max(0, Math.min(1, val))
  }

  function toggleMute() {
    isMuted.value = !isMuted.value
  }

  function setFullscreen(val: boolean) {
    isFullscreen.value = val
  }

  return {
    currentTime,
    isPlaying,
    masterVolume,
    isMuted,
    isFullscreen,
    playbackSpeed,
    isLooping,
    activeSegment,
    segmentCurrentTime,
    play,
    pause,
    togglePlay,
    seek,
    step,
    setVolume,
    toggleMute,
    setFullscreen,
  }
})
