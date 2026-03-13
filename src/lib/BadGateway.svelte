<script>
  import { badGatewayMeme } from '$lib/memeStore';
  import { fade } from 'svelte/transition';
</script>

{#if $badGatewayMeme.show}
  <div transition:fade={{ duration: 500 }} class="meme-overlay">
    <div class="meme-content"> 
      <h1>502: BAD GATEWAY</h1>
      <img src={$badGatewayMeme.image} alt="502 bad gateway meme" />
      <button 
        transition:fade={{ duration: 500 }} 
        class="close-btn"
        onclick={() => $badGatewayMeme.show = false}
      >
        back
      </button>
    </div>
  </div>
{/if}

<style>
  /*style is with ai (--> idc about looks, not a designer)*/
  .meme-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.9);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999;
    color: white;
  }

  .meme-content {
    display: flex;
    flex-direction: column; /* Stacks children vertically */
    align-items: center;    /* Centers children horizontally */
    gap: 20px;             /* Adds space between H1, IMG, and BUTTON */
    text-align: center;
  }

  .meme-content img {
    max-width: 80%;
    max-height: 60vh;      /* Prevents image from pushing button off screen */
    border: 5px solid white;
    border-radius: 10px;
  }

  .close-btn {
    padding: 10px 20px;
    cursor: pointer;
    background: white;
    color: black;
    border: none;
    border-radius: 5px;
    font-weight: bold;
    transition: transform 0.2s;
  }
</style>