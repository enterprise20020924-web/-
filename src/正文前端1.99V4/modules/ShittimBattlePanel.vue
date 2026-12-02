<template>
  <div class="shittim-panel-host">
    <ShittimContactDirectory
      v-if="directoryVisited"
      v-show="selectedContact === null"
      :present-contacts="presentContacts"
      :contact-factions="contactFactions"
      @close="emit('close')"
      @select="emit('select', $event)"
    />
    <ShittimOpponentDossier
      v-if="selectedContact !== null"
      :contact="selectedContact"
      :has-first-win="hasFirstWin"
      :battle-pending="battlePending"
      :battle-notice="battleNotice"
      @close="emit('close')"
      @back="emit('back')"
      @start="emit('start')"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import ShittimContactDirectory from './ShittimContactDirectory.vue';
import ShittimOpponentDossier, { useOpponentFirstWins } from './ShittimOpponentDossier.vue';
import type { ContactFaction, RelationshipContact } from '../mobile/relationship-runtime';
const props = withDefaults(
  defineProps<{
    presentContacts: RelationshipContact[];
    contactFactions: ContactFaction[];
    selectedContact: RelationshipContact | null;
    battlePending?: boolean;
    battleNotice?: string | null;
  }>(),
  { battlePending: false, battleNotice: null },
);
const directoryVisited = ref(props.selectedContact === null);
watch(() => props.selectedContact === null, visible => {
  if (visible) directoryVisited.value = true;
});
const hasFirstWin = useOpponentFirstWins(() => props.battlePending);
const emit = defineEmits<{ close: []; back: []; select: [contact: RelationshipContact]; start: [] }>();
</script>

<style scoped>
.shittim-panel-host {
  container: shittim-panel / size;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
