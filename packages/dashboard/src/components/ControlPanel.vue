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
import { useContractStore } from '../stores/contract'

const editor = useContractStore()
</script>

<template>
  <div class="control-panel">
    <PaletteControl />
    <TypographyControl />
    <SpacingControl />
    <DensityControl />
    <RadiusControl />
    <MotionControl />
    <ShellControl />
    <h2 class="group-title">Effects</h2>
    <SurfaceControl />
    <HoverControl />
    <PointerControl />
    <EntranceControl />
    <h2 class="group-title">Components</h2>
    <NavigationControl />
    <p class="summary" aria-live="polite">{{ editor.summary() }}</p>
  </div>
</template>
