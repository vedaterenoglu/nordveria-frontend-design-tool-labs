<script setup lang="ts">
import PaletteControl from './controls/PaletteControl.vue'
import TypographyControl from './controls/TypographyControl.vue'
import SpacingControl from './controls/SpacingControl.vue'
import DensityControl from './controls/DensityControl.vue'
import RadiusControl from './controls/RadiusControl.vue'
import MotionControl from './controls/MotionControl.vue'
import ShellControl from './controls/ShellControl.vue'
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
    <p class="summary" aria-live="polite">{{ props.editor.summary() }}</p>
  </div>
</template>
