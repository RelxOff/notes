<script lang="ts">
  import LoginPopup from '$lib/LoginPopup.svelte';
  import { browser } from '$app/environment';
  let { children } = $props();
  
</script>

<svelte:head>
  <link rel="icon" type="image/png" href="/images/favicon.png" />
  <title>Notes</title>
</svelte:head>

{#if browser}
  <LoginPopup />
{/if}

<header class="main-header">
  <nav class="nav-container">
    <div class="logo">
      <a href="/">notes</a>
    </div>
    <div class="header-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/editor" class="nav-link">Editor</a>
      <a href="/uploader" class="nav-link">Uploader</a>
      <a href="/login" class="nav-link">Login</a>
      <a href="/register" class="nav-link">Register</a>
    </div>
  </nav>
</header>

<main class="content">
  {@render children()}
</main>

<footer class="main-footer">
  <div class="footer-container">
    <p>&copy; {new Date().getFullYear()} notes. Alle Rechte vorbehalten. hihi</p>
    <div class="footer-links">
      <a href="/impressum" class="nav-link">Impressum ಠಿ_ಠ</a>
      <a href="/datenschutz" class="nav-link">Datenschutz ಠಿ_ಠ</a>
    </div>
  </div>
</footer>

<style>
  :root {
    --willow-bg: #1e1e1e;
    --willow-surface: #252525;     
    --willow-border: #333333;
    --willow-text: #dcdcdc;   
    --willow-accent: #4a90e2;
  }
  :global(html, body) {
    height: 100%; /* Wichtig für die Prozent-Referenz */
    margin: 0;
    padding: 0;
  }
  :global(body) {
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    overflow-y:auto;
    background-color: var(--willow-bg);
    color: var(--willow-text);
  }
  .main-header, .main-footer {
    background-color: var(--willow-surface);
    padding: 0.75rem 1.5rem;
  }
  .main-header {
    top: 0;
    z-index: 1000;
  }
  .main-footer {
    flex-shrink: 0;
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
    color: var(--willow-text);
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
    display: inline-block;
    box-sizing: border-box;
  }
  .nav-link:hover {
    color: var(--willow-accent);
  }
  .footer-container p {
    color: #999;
    font-size: 0.85rem;
    margin: 0;
  }
  .content {
    flex: 1; /* restlichen platz einnehmen */
    display: flex;
    flex-direction: column; /* Wichtig für die vertikale Zentrierung */
    width: 100%; /* volle breite einnehmen */
    flex-grow: 1;
    overflow-x: hidden; /* Verhindert horizontales Scrollen strikt */
    overflow-y: auto;   /* Erlaubt vertikales Scrollen nur wenn nötig */
    background-color: var(--willow-bg)
  }
</style>
