<script lang="ts">
    let { children } = $props();
</script>


<nav>
    <a href="/">Home</a>
    <a href="/editor">Editor</a>
    <a href="/uploader">Uploader</a>
</nav>


<svelte:head>
    <link rel="icon" type="image/png" href="/images/favicon.png" />
</svelte:head>

{@render children()}
