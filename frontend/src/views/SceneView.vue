<script setup lang="ts">
import { ref } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue';

const ready = ref(false)
</script>

<template>
    <div class="view">
        <SceneCanvas class="scene" @ready="ready = true" />
    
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
</style>