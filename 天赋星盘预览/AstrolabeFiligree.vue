<template>
  <g class="armillary-filigree" stroke="#020824" stroke-linecap="round" stroke-linejoin="round" opacity=".6">
    <g v-for="angle in ornamentAngles" :key="angle" :transform="`rotate(${angle})`">
      <path d="M-38-113C-51-122-42-144-24-143C-9-142-13-123-25-128C-34-132-24-139-21-133M-35-118C-18-120-5-134-3-152C-1-171-12-182-29-174C-40-169-33-156-24-160C-17-164-27-171-29-165" stroke-width="5.4"/>
      <path d="M38-113C51-122 42-144 24-143C9-142 13-123 25-128C34-132 24-139 21-133M35-118C18-120 5-134 3-152C1-171 12-182 29-174C40-169 33-156 24-160C17-164 27-171 29-165" stroke-width="5.4"/>
      <path d="M0-117C-12-127-13-141 0-153C13-141 12-127 0-117ZM-8-177Q0-189 8-177L0-169Z" fill="#020824" stroke="none"/>
      <path d="M-43-150Q-56-156-47-168M43-150Q56-156 47-168" stroke-width="3.2"/>
    </g>
  </g>
</template>

<script setup lang="ts">
// Shared verbatim from the general astrolabe's original annular engraving.
const ornamentAngles=Array.from({length:8},(_,index)=>22.5+index*45);
</script>
