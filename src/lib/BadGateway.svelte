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
    flex-direction: column;
    align-items: center;
    gap: 20px;
    text-align: center;
  }

  .meme-content img {
    max-width: 80%;
    max-height: 60vh;
    border: 5px solid white;
    border-radius: 10px;
  }

  .close-btn {
    cursor: pointer;
    transition: transform 0.2s;
    display: inline-block;
    background-color: #5865F2;
    color: #ffffff;
    padding: 10px 20px;
    text-decoration: none;
    border-radius: 6px;
    border: none;
    font-weight: bold;
    margin-top: 1rem;
    transition: transform 0.2s, background 0.3s;
  }

  .close-btn:hover {
    background-color: #4752c4;
    box-shadow: 0 0 15px rgba(88, 101, 242, 0.4);
  }
</style>