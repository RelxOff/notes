<script lang="ts">
    let { children } = $props();
</script>

<svelte:head>
    <link rel="icon" type="image/png" href="/images/favicon.png" />
    <title>Meine App</title>
</svelte:head>

<header class="main-header">
    <nav class="nav-container">
        <div class="logo">
            <a href="/">notes</a>
        </div>
        <div class="links">
            <a href="/" class="nav-link">Home</a>
            <a href="/editor" class="nav-link">Editor</a>
            <a href="/uploader" class="nav-link">Uploader</a>
        </div>
    </nav>
</header>

<main class="content">
    {@render children()}
</main>

<style>
        :global(body) {
        margin: 0;
        padding: 0;
    }

    .main-header {
        background-color: #b9b9b9;
        border-bottom: 1px solid #eaeaea;
        padding: 0.75rem 1.5rem;
        position: sticky;
        top: 0;
        z-index: 1000;
    }

    .nav-container {
        max-width: 1200p;
        margin: 0 auto;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .logo a {
        font-weight: bold;
        font-size: 1.25rem;
        text-decoration: none;
        color: #333;
    }

    .links {
        display: flex;
        gap: 1.5rem;
    }

    .nav-link {
        text-decoration: none;
        color: #666;
        font-weight: 500;
        transition: color 0.2s ease;
        padding: 0.5rem 0;
    }

    .nav-link:hover {
        color: #2600ff;
    }
</style>