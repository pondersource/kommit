<script>
export let RSReplacedItems = [];
export let RSReplacedDispatchRestore;
export let RSReplacedDispatchForget;

import { OLSKLocalized } from 'OLSKInternational';
import OLSKString from 'OLSKString';

const uText = function (item) {
	return OLSKString.OLSKStringFormatted(OLSKLocalized(!item.now ? 'RSReplacedRemovedText' : (item.mine ? 'RSReplacedChangedText' : 'RSReplacedReturnedText')), item.name);
};
</script>

{#each RSReplacedItems as item (item.key) }
	<div class="RSReplaced OLSKDecor OLSKCommonEdgeTop" role="status">
		<span class="RSReplacedText">{ uText(item) }</span>
		<button class="RSReplacedRestoreButton OLSKDecorPress" on:click={ () => RSReplacedDispatchRestore(item) }>{ OLSKLocalized(item.mine ? 'RSReplacedRestoreButtonText' : 'RSReplacedRemoveButtonText') }</button>
		<button class="RSReplacedForgetButton OLSKDecorPress" on:click={ () => RSReplacedDispatchForget(item) }>{ OLSKLocalized(item.now ? 'RSReplacedKeepButtonText' : 'RSReplacedLeaveButtonText') }</button>
	</div>
{/each}

<style>
.RSReplaced {
	padding: 7px 10px;

	background: var(--OLSKCommonBackground);
	color: var(--OLSKCommonForeground);

	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 7px;
}

.RSReplacedText {
	flex: 1 1 240px;
}
</style>
