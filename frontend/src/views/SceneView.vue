<script setup lang="ts">
import { onMounted , ref } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue';
import { loadRoadNet } from '@/api/load';
import type { RoadNet } from '@/types/roadnet';


const ready = ref(false)
const roadnet = ref<RoadNet | null>(null)
const error = ref<string | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    roadnet.value = await loadRoadNet()
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})

</script>

<template>
    <div class="view">
        <div v-if="loading" class="hint">正在加载路网…</div>
        <div v-else-if="error" class="hint error">{{ error }}</div>
        <SceneCanvas v-else-if="roadnet" class="scene" :roadnet="roadnet" @ready="ready = true" />
    
    </div>
</template>


<style scoped>
.view {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
}

.scene {
    position: absolute;
    inset: 0;
}

.hint {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 14px/1.6 system-ui, sans-serif;
  color: #666;
  pointer-events: none;
}

.hint.error {
  color: #c0392b;
  padding: 0 24px;
  text-align: center;
  white-space: pre-wrap;
}

</style>