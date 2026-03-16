<script lang="ts">
  import { authPopup } from './authStore';
  import { goto } from '$app/navigation';
  import { fade, scale } from 'svelte/transition';

  function redirectToLogin() {
    authPopup.set({ show: false, message: '' });
    goto('/login');
  }
</script>

{#if $authPopup.show}
  <div 
    class="popup-overlay" 
    transition:fade={{ duration: 250 }}
    role="presentation"
  >
    <div 
      class="popup-card" 
      transition:scale={{ duration: 200, start: 0.95 }} 
      role="alertdialog" 
      aria-modal="true"
      aria-labelledby="modal-title"
      tabindex="-1"
    >
      <h2 id="modal-title" class="popup-title">access denied</h2>
      <p class="popup-message">
        {$authPopup.message}
      </p>
      
      <div class="popup-actions">
        <button type="button" class="btn-login" onclick={redirectToLogin}>
          login
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  /*style is with ai (--> idc about looks, not a designer)*/
  .popup-overlay {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.8);
    backdrop-filter: blur(10px); 
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 999999;
    pointer-events: all; /* prevent clicks to close */
  }

  .popup-card {
    pointer-events: auto; /* catches clicks */
    background: var(--willow-surface);
    padding: 2.5rem;
    border-radius: 12px;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    max-width: 400px;
    width: 90%;
    text-align: center;
    border: 1px solid var(--willow-border);
  }

  .popup-card {
    position: relative;
    background-color: var(--willow-surface);
    border: 1px solid var(--willow-border);
    padding: 2.5rem;
    border-radius: 12px;
    max-width: 400px;
    width: 90%;
    text-align: center;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
  }

  .popup-title {
    color: var(--willow-accent);
    margin: 0 0 1rem 0;
    font-size: 1.5rem;
  }

  .popup-message {
    color: var(--willow-text);
    margin-bottom: 2rem;
    line-height: 1.6;
  }

  .popup-actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  button {
    padding: 0.8rem;
    border-radius: 6px;
    border: none;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-login {
    background-color: var(--willow-accent);
    color: white;
  }

  button:active {
    transform: scale(0.98);
  }
</style>