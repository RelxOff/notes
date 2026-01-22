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
        <div class="header-links">
            <a href="/" class="nav-link">Home</a>
            <a href="/editor" class="nav-link">Editor</a>
            <a href="/uploader" class="nav-link">Uploader</a>
        </div>
    </nav>
</header>

<main class="content">
    {@render children()}
</main>

<footer class="main-footer">
    <div class="footer-container">
        <p>&copy; {new Date().getFullYear()} notes. Alle Rechte vorbehalten.</p>
        <div class="footer-links">
            <a href="/impressum" class="nav-link">Impressum</a>
            <a href="/datenschutz" class="nav-link">Datenschutz</a>
        </div>
    </div>
</footer>

<style>
    :global(body) {
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        min-height: 100vh; /* <-- Sorgt dafür, dass der Footer unten bleibt */
    }

    .main-header, .main-footer {
        background-color: #b9b9b9;
        padding: 0.75rem 1.5rem;
    }

    .main-header {
        border-bottom: 1px solid #eaeaea;
        position: sticky;
        top: 0;
        z-index: 1000;
    }

    .main-footer {
        border-top: 1px solid #eaeaea;
        margin-top: auto; /* <-- Schiebt den Footer ans Ende der Seite */
    }

    .nav-container, .footer-container {
        max-width: 1200px;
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
    
    .header-links, .footer-links {
        display: flex;
        gap: 1.5rem;
    }
    
    .nav-link {
        text-decoration: none;
        color: #666;
        font-weight: 500;
        transition: color 0.2s ease;
        padding: 0.5rem 0;
        font-size: 0.9rem;
    }
    
    .nav-link:hover {
        color: #2107b2;
    }
    
    .footer-container p {
        color: #666;
        font-size: 0.85rem;
        margin: 0;
    }
    
    /* Hauptinhalt-Stil */
    .content {
        flex: 1; 
        max-width: 1200px;
        width: 100%;
        box-sizing: border-box;
    }
</style>