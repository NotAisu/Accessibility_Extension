<script lang="ts">
	async function handleCopy() {
		const data = "Hello World!";
		await navigator.clipboard.writeText(data);
		alert(`Copied "${data}" to clipboard!`);
	}
</script>

<button style="word-spacing: 0.05em !important" class="btn preset-filled" onclick={handleCopy}>Copy to Clipboard</button>
