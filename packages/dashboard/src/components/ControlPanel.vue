<script setup lang="ts">
import PaletteControl from './controls/PaletteControl.vue'
import TypographyControl from './controls/TypographyControl.vue'
import SpacingControl from './controls/SpacingControl.vue'
import DensityControl from './controls/DensityControl.vue'
import RadiusControl from './controls/RadiusControl.vue'
import MotionControl from './controls/MotionControl.vue'
import ShellControl from './controls/ShellControl.vue'
import SurfaceControl from './controls/SurfaceControl.vue'
import HoverControl from './controls/HoverControl.vue'
import PointerControl from './controls/PointerControl.vue'
import EntranceControl from './controls/EntranceControl.vue'
import NavigationControl from './controls/NavigationControl.vue'
import type { Editor } from '../state/contract'

const props = defineProps<{ editor: Editor }>()
</script>

<template>
  <div class="control-panel">
    <PaletteControl :editor="props.editor" />
    <TypographyControl :editor="props.editor" />
    <SpacingControl :editor="props.editor" />
    <DensityControl :editor="props.editor" />
    <RadiusControl :editor="props.editor" />
    <MotionControl :editor="props.editor" />
    <ShellControl :editor="props.editor" />
    <h2 class="group-title">Effects</h2>
    <SurfaceControl :editor="props.editor" />
    <HoverControl :editor="props.editor" />
    <PointerControl :editor="props.editor" />
    <EntranceControl :editor="props.editor" />
    <h2 class="group-title">Components</h2>
    <NavigationControl :editor="props.editor" />
    <p class="summary" aria-live="polite">{{ props.editor.summary() }}</p>
  </div>
</template>
