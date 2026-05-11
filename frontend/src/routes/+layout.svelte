<script lang="ts">
  import LoginPopup from '$lib/LoginPopup.svelte';
  import BadGateway from '$lib/BadGateway.svelte';
  import ErrorPopup from '$lib/PopUp/Error/ErrorPopup.svelte';
  import { browser } from '$app/environment';
  import eyebrowUrl from '../images/raised-eyebrow-white.svg';
  import { page } from '$app/state';

  let { children } = $props();
</script>

<svelte:head>
  <link rel="icon" type="image/png" href="/images/favicon.png?v=1" /> <!-- mybe remove ?v=1-->
  <title>Notes</title>
</svelte:head>

{#if browser}
  <LoginPopup />
  <BadGateway />
  <ErrorPopup />
{/if}

{#if !page.url.pathname.startsWith('/admin')}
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
{/if}

<main class="content">
  {@render children()}
</main>

<footer class="main-footer">
  <div class="footer-container">
    <p>
      &copy; {new Date().getFullYear()} notes. Alle Rechte vorbehalten.
      <img src={eyebrowUrl} alt="Raised Eyebrow" class="inline-emoji" />
    </p>
    <div class="footer-links">
      <a href="/impressum" class="nav-link">
        Impressum ಠಿ_ಠ
        <img src={eyebrowUrl} alt="Raised Eyebrow" class="inline-emoji" />
      </a>
      <a href="/datenschutz" class="nav-link">
        Datenschutz ಠಿ_ಠ
        <img src={eyebrowUrl} alt="Raised Eyebrow" class="inline-emoji" />
      </a>
    </div>
  </div>
</footer>

<style>
  /*style is with ai and from svar colours copied (--> idc about looks, not a designer)*/
  :root {
    --willow-bg: #1e1e1e;
    --willow-surface: #252525;     
    --willow-border: #333333;
    --willow-text: #dcdcdc;   
    --willow-accent: #4a90e2;
  }
  :global(html, body) {
    height: 100%; 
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
    display: inline-flex;
    align-items: center; 
    gap: 0.3em; 
    text-decoration: none;
    line-height: 1;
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
    flex: 1;
    display: flex;
    flex-direction: column;
    width: 100%;
    flex-grow: 1;
    overflow-x: hidden;
    overflow-y: auto;
    background-color: var(--willow-bg)
  }
  .inline-emoji {
    height: 1.5em;
    width: 1.5em;
    position: relative;
    top: -0.05em;
    vertical-align: middle;
  }
</style>
