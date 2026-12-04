<script setup lang="ts">
import { ref, computed } from 'vue'
import { useProjectStore } from '@/stores/projectStore'
import { useVideoStore } from '@/stores/videoStore'
import { useEditorStore } from '@/stores/editorStore'
import TimelineTrack from './TimelineTrack.vue'
import TimelineClip from './TimelineClip.vue'
import { videoService } from '@/services/videoService'
import {
  Sparkles,
  Film,
  Type,
  Wand2,
  ZoomIn,
  ZoomOut,
  Scissors,
  Split,
  Plus,
  Upload,
} from 'lucide-vue-next'

const projectStore = useProjectStore()
const videoStore = useVideoStore()
const editorStore = useEditorStore()

const timelineBodyRef = ref<HTMLDivElement | null>(null)
const track1FileInputRef = ref<HTMLInputElement | null>(null)
const isUploadingTrack1 = ref(false)
let isScrubbing = false

// Playhead position (0 to 100%)
const playheadPercent = computed(() => {
  return (videoStore.currentTime / projectStore.duration) * 100
})

const splitPercent = computed(() => {
  return (projectStore.aiDuration / projectStore.duration) * 100
})

const userPercent = computed(() => {
  return (6 / projectStore.duration) * 100
})

const aiDurationOptions: (10 | 8 | 6)[] = [10, 8, 6]

function handleSelectAiDuration(sec: 10 | 8 | 6) {
  projectStore.setAiDuration(sec)
  if (videoStore.currentTime > projectStore.duration) {
    videoStore.seek(projectStore.duration)
  }
}

// Dynamic time markers for the ruler (16s, 14s, or 12s)
const markers = computed(() => {
  const total = projectStore.duration
  const split = projectStore.aiDuration
  const list: { time: number; label: string }[] = []
  for (let t = 0; t <= total; t += 2) {
    const pad = t < 10 ? `0${t}` : `${t}`
    list.push({
      time: t,
      label: t === split ? `00:${pad} (Split)` : `00:${pad}`,
    })
  }
  return list
})

function getEventTime(e: MouseEvent | TouchEvent): number {
  if (!timelineBodyRef.value) return 0
  const rect = timelineBodyRef.value.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  const relativeX = clientX - rect.left
  const ratio = Math.max(0, Math.min(1, relativeX / rect.width))
  return ratio * projectStore.duration
}

function onRulerMouseDown(e: MouseEvent) {
  isScrubbing = true
  const t = getEventTime(e)
  videoStore.seek(t)

  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
}

function onMouseMove(e: MouseEvent) {
  if (!isScrubbing) return
  const t = getEventTime(e)
  videoStore.seek(t)
}

function onMouseUp() {
  isScrubbing = false
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseup', onMouseUp)
}

function selectClip(track: 'ai' | 'user' | 'text', id?: string) {
  if (track === 'ai') {
    editorStore.setActiveTab('ai')
    videoStore.seek(2)
  } else if (track === 'user') {
    editorStore.setActiveTab('media')
    videoStore.seek(projectStore.aiDuration + 1)
  } else if (track === 'text' && id) {
    editorStore.setSelectedTextId(id)
    editorStore.setActiveTab('text')
  }
}

function triggerTrack1Upload() {
  track1FileInputRef.value?.click()
}

async function handleTrack1FileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  const validation = videoService.validateVideoFile(file)
  if (!validation.valid) {
    editorStore.notify('error', validation.error || 'Invalid video file')
    target.value = ''
    return
  }

  try {
    isUploadingTrack1.value = true
    const clip = await videoService.createClipFromFile(file)
    projectStore.setAIVideo(clip)
    videoStore.seek(0)
    editorStore.notify('success', `Video "${file.name}" ditambahkan ke Track 1 (00:00 - 00:${projectStore.aiDuration < 10 ? '0' : ''}${projectStore.aiDuration})`)

    videoService.uploadToBlob(file)
      .then((uploaded) => {
        if (uploaded?.url && projectStore.aiVideo && projectStore.aiVideo.id === clip.id) {
          projectStore.aiVideo.cloudUrl = uploaded.url
        }
      })
      .catch((err) => {
        console.warn('Cloud sync skipped:', err.message)
      })
  } catch (err: any) {
    editorStore.notify('error', err.message || 'Gagal memproses video yang diupload')
  } finally {
    isUploadingTrack1.value = false
    target.value = ''
  }
}
</script>

<template>
  <div class="h-64 bg-[#171717] border-t border-[#2c2c2c] flex flex-col select-none shrink-0">
    <!-- Timeline Top Bar -->
    <div class="h-9 px-4 bg-[#1c1c1c] border-b border-[#262626] flex items-center justify-between text-xs">
      <div class="flex items-center gap-2">
        <span class="font-medium text-zinc-300 text-xs flex items-center gap-1.5">
          <Split class="w-3.5 h-3.5 text-zinc-500" />
          <span>Timeline</span>
        </span>
        <span class="text-[10px] text-zinc-500 font-mono bg-[#242424] px-1.5 py-0.5 rounded">
          Playhead: {{ videoService.formatTime(videoStore.currentTime, true) }}
        </span>
      </div>

      <div class="flex items-center gap-3">
        <!-- Track 1 Duration Selector (10s / 8s / 6s) -->
        <div class="flex items-center gap-1 bg-[#161616] border border-[#2a2a2a] rounded px-1 py-0.5">
          <span class="text-[10px] text-zinc-500 px-1">Clip 1:</span>
          <button
            v-for="dur in aiDurationOptions"
            :key="dur"
            type="button"
            @click="handleSelectAiDuration(dur)"
            class="px-1.5 py-0.5 rounded text-[10px] font-mono transition"
            :class="[
              projectStore.aiDuration === dur
                ? 'bg-[#374b3c] text-[#c4dcc9] font-semibold'
                : 'text-zinc-500 hover:text-zinc-200'
            ]"
          >
            {{ dur }}s
          </button>
        </div>

        <!-- Marker Legend -->
        <div class="hidden sm:flex items-center gap-2 text-[10px] font-mono">
          <span class="flex items-center gap-1 text-zinc-400">
            <span class="w-2 h-2 rounded-sm bg-[#4e7d5b]"></span> AI ({{ projectStore.aiDuration }}s)
          </span>
          <span class="flex items-center gap-1 text-zinc-400">
            <span class="w-2 h-2 rounded-sm bg-[#54718c]"></span> User (6s)
          </span>
        </div>

        <!-- Zoom Controls -->
        <div class="flex items-center gap-1 text-zinc-500">
          <button
            @click="editorStore.timelineZoom = Math.max(1, editorStore.timelineZoom - 0.25)"
            class="p-1 hover:text-zinc-200 rounded"
            title="Zoom Out"
          >
            <ZoomOut class="w-3.5 h-3.5" />
          </button>
          <span class="font-mono text-[10px] text-zinc-500">{{ Math.round(editorStore.timelineZoom * 100) }}%</span>
          <button
            @click="editorStore.timelineZoom = Math.min(2, editorStore.timelineZoom + 0.25)"
            class="p-1 hover:text-zinc-200 rounded"
            title="Zoom In"
          >
            <ZoomIn class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>

    <!-- Timeline Workspace -->
    <div class="flex-1 flex flex-col relative overflow-hidden">
      <!-- Time Ruler Row -->
      <div class="flex items-center h-6 bg-[#191919] border-b border-[#242424]">
        <!-- Fixed tracks corner -->
        <div class="w-36 shrink-0 px-3 border-r border-[#242424] text-[10px] font-mono text-zinc-600 flex items-center justify-between">
          <span>TRACKS</span>
          <span class="text-zinc-600">{{ projectStore.duration }}s</span>
        </div>

        <!-- Ruler Body -->
        <div
          ref="timelineBodyRef"
          class="flex-1 relative h-full cursor-pointer overflow-hidden"
          @mousedown="onRulerMouseDown"
        >
          <!-- Ruler Ticks -->
          <div
            v-for="m in markers"
            :key="m.time"
            class="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
            :class="[
              m.time === 0 ? 'items-start' : m.time === projectStore.duration ? '-translate-x-full items-end' : '-translate-x-1/2 items-center'
            ]"
            :style="{ left: `${(m.time / projectStore.duration) * 100}%` }"
          >
            <span
              class="text-[9px] font-mono pt-0.5 leading-none whitespace-nowrap"
              :class="m.time === projectStore.aiDuration ? 'text-zinc-200 font-semibold' : 'text-zinc-600'"
            >
              {{ m.label }}
            </span>
            <div
              class="w-px h-1.5"
              :class="m.time === projectStore.aiDuration ? 'bg-zinc-400' : 'bg-[#3a3a3a]'"
            ></div>
          </div>
        </div>
      </div>

      <!-- Tracks Container with Interactive Playhead -->
      <div class="flex-1 relative overflow-y-auto overflow-x-hidden">
        <!-- Playhead line across all tracks -->
        <div
          class="absolute top-0 bottom-0 w-0.5 bg-[#d4d2cf] z-30 pointer-events-none transition-none"
          :style="{ left: `calc(9rem + (100% - 9rem) * ${playheadPercent / 100})` }"
        >
          <div class="w-2.5 h-2.5 bg-[#d4d2cf] rotate-45 -translate-x-[5px] -translate-y-0.5"></div>
        </div>

        <!-- TRACK 1: AI VIDEO (00:00 - 00:aiDuration) -->
        <TimelineTrack name="TRACK 1: AI VIDEO" :icon="Sparkles" badgeColor="bg-[#4e7d5b]" :splitPercent="splitPercent">
          <TimelineClip
            v-if="projectStore.aiVideo"
            :title="projectStore.aiVideo.name || 'Veo AI Generated Clip'"
            :subtitle="`${projectStore.aiDuration}.0s [00:00 - 00:${projectStore.aiDuration < 10 ? '0' : ''}${projectStore.aiDuration}]`"
            :startTime="0"
            :duration="projectStore.aiDuration"
            :totalDuration="projectStore.duration"
            colorClass="bg-[#374b3c] border-[#4e7d5b] text-[#c4dcc9]"
            :isActive="videoStore.activeSegment === 'ai'"
            @click="selectClip('ai')"
          />
          <div
            v-else
            class="absolute left-0 top-1 bottom-1 rounded border border-dashed border-[#3a4a3e] bg-[#1e221e] text-[#6f8f76] text-[11px] font-medium flex items-center justify-center gap-2 px-2 overflow-hidden"
            :style="{ width: `${splitPercent}%` }"
          >
            <button
              type="button"
              @click="editorStore.setActiveTab('ai')"
              class="flex items-center gap-1 px-2 py-1 rounded hover:bg-[#242a24] hover:text-[#8eb596] transition whitespace-nowrap"
            >
              <Plus class="w-3 h-3 shrink-0" />
              <span>Generate {{ projectStore.aiDuration }}s AI Video</span>
            </button>
            <span class="text-[#3a4a3e] select-none">|</span>
            <button
              type="button"
              @click="triggerTrack1Upload"
              :disabled="isUploadingTrack1"
              class="flex items-center gap-1 px-2 py-1 rounded hover:bg-[#242a24] hover:text-[#8eb596] transition whitespace-nowrap disabled:opacity-50"
            >
              <Upload class="w-3 h-3 shrink-0" />
              <span>{{ isUploadingTrack1 ? 'Uploading...' : 'Upload Video Manual' }}</span>
            </button>
            <input
              ref="track1FileInputRef"
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              class="hidden"
              @change="handleTrack1FileSelect"
            />
          </div>
        </TimelineTrack>

        <!-- TRACK 2: USER VIDEO -->
        <TimelineTrack name="TRACK 2: USER VIDEO" :icon="Film" badgeColor="bg-[#54718c]" :splitPercent="splitPercent">
          <TimelineClip
            v-if="projectStore.userVideo"
            :title="projectStore.userVideo.name"
            :subtitle="`6.0s [00:${projectStore.aiDuration < 10 ? '0' : ''}${projectStore.aiDuration} - 00:${projectStore.duration}]`"
            :startTime="projectStore.aiDuration"
            :duration="6"
            :totalDuration="projectStore.duration"
            colorClass="bg-[#39434e] border-[#54718c] text-[#c8d6e4]"
            :isActive="videoStore.activeSegment === 'user'"
            @click="selectClip('user')"
          />
          <div
            v-else
            @click="editorStore.setActiveTab('media')"
            class="absolute top-1 bottom-1 rounded border border-dashed border-[#3a4450] bg-[#1d2126] text-[#71879c] text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-[#232830] transition"
            :style="{ left: `${splitPercent}%`, width: `${userPercent}%` }"
          >
            <Plus class="w-3 h-3" />
            <span>Upload 6s Video</span>
          </div>
        </TimelineTrack>

        <!-- TRACK 3: TEXT -->
        <TimelineTrack name="TRACK 3: TEXT" :icon="Type" badgeColor="bg-amber-500" :splitPercent="splitPercent">
          <TimelineClip
            v-for="textItem in projectStore.texts"
            :key="textItem.id"
            :title="textItem.text || 'Text Layer'"
            :subtitle="`${textItem.startTime}s - ${textItem.endTime}s`"
            :startTime="textItem.startTime"
            :duration="textItem.endTime - textItem.startTime"
            :totalDuration="projectStore.duration"
            colorClass="bg-[#4a3e28] border-[#9c7a3c] text-[#e3d3ae] font-medium"
            :isActive="editorStore.selectedTextId === textItem.id"
            @click="selectClip('text', textItem.id)"
          />
        </TimelineTrack>

        <!-- TRACK 4: EFFECT -->
        <TimelineTrack name="TRACK 4: EFFECT" :icon="Wand2" badgeColor="bg-[#6f5f85]" :splitPercent="splitPercent">
          <TimelineClip
            title="Cinematic Filters & Particle Overlay"
            :subtitle="`Applied on Klip 1 (00:00 - 00:${projectStore.aiDuration < 10 ? '0' : ''}${projectStore.aiDuration})`"
            :startTime="0"
            :duration="projectStore.aiDuration"
            :totalDuration="projectStore.duration"
            colorClass="bg-[#413a4c] border-[#6f5f85] text-[#d3cbe0]"
            @click="editorStore.setActiveTab('filters')"
          />
        </TimelineTrack>
      </div>
    </div>
  </div>
</template>
