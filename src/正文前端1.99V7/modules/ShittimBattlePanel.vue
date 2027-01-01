<template>
  <div class="shittim-panel-host">
    <ShittimDossierScene v-if="!phonePresentation" :detail="selectedContact !== null" />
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
      :is-present="isSelectedContactPresent"
      :has-first-win="hasFirstWin"
      :battle-pending="battlePending"
      :battle-notice="battleNotice"
      @close="emit('close')"
      @back="emit('back')"
      @start="emit('start', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import ShittimContactDirectory from './ShittimContactDirectory.vue';
import ShittimDossierScene from '../vector/ShittimDossierScene.vue';
import ShittimOpponentDossier, { useOpponentFirstWins } from './ShittimOpponentDossier.vue';
import { isSameRelationshipName, type ContactFaction, type RelationshipContact } from '../mobile/relationship-runtime';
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
const phonePresentation = usePhonePresentation();
watch(() => props.selectedContact === null, visible => {
  if (visible) directoryVisited.value = true;
});
const hasFirstWin = useOpponentFirstWins(() => props.battlePending);
const isSelectedContactPresent = computed(() => {
  const target = props.selectedContact;
  if (!target) return false;
  return props.presentContacts.some(contact => isSameRelationshipName(contact.name, target.name));
});
const emit = defineEmits<{ close: []; back: []; select: [contact: RelationshipContact]; start: [challengeNote?: string] }>();
</script>

<style scoped>
.shittim-panel-host {
  position: relative;
  isolation: isolate;
  container: shittim-panel / size;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
