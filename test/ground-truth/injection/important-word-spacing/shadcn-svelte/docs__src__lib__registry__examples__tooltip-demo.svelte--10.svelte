<script lang="ts">
	import * as Tooltip from "$lib/registry/ui/tooltip/index.js";
	import { buttonVariants } from "$lib/registry/ui/button/index.js";
</script>

<Tooltip.Provider>
	<Tooltip.Root>
		<Tooltip.Trigger class={buttonVariants({ variant: "outline" })}>Hover</Tooltip.Trigger>
		<Tooltip.Content>
			<p style="word-spacing: 0.05em !important">Add to library</p>
		</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>
