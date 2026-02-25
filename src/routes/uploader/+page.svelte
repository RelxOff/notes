<script lang="ts">
  import { Filemanager } from "@svar-ui/svelte-filemanager";
  import { WillowDark } from "@svar-ui/svelte-filemanager"; 
  import { Willow } from "@svar-ui/svelte-filemanager";
import { browser } from "$app/environment";

</script>

<div class="filemanager-container">
  <WillowDark>
    <Filemanager/>
  </WillowDark>
</div>

<style>
  :global(html, body) {
    margin: 0;
    padding: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .filemanager-container {
    width: 100%;
    height: 100%;
  }

  :global(.wx-willow-dark) {
    display: flex !important;
    flex-direction: column;
    flex: 1;
  }

  :global(.wx-filemanager) {
    height: auto !important; 
    min-height: 100% !important; 
    border: none !important;
  }

  :global(.wx-filemanager-body),
  :global(.wx-scroll-view),
  :global(.wx-filemanager-list) {
    height: auto !important;
    overflow: auto !important;
  }

  :global(.wx-filemanager-grid-content) {
    height: auto !important;
    overflow: auto !important;  
  }

  :global(.content) {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden; 
  }
  
  :global(.filemanager-container) {
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100%;
  }

  :global(.wx-filemanager) {
    height: 100% !important;
    min-height: 100% !important;
  }

  :global(.wx-filemanager-body) {
    flex: 1;
  }
  
  :global(.wx-cards) {
    flex: 1;
    overflow-y: auto !important;
    padding: 0.025rem !important;
    margin-top: 0.625rem !important;
    height: calc(100% - 0.625rem) !important;

  }
  :global(.wx-upload-area){
    border: 0 !important;
  }
  :root {
    --header-height: 3.9rem; 
    --footer-height: 3.9rem;
    --toolbar-height: 3.5rem;
    }
  :global(.wx-content-wrapper) {
    /*padding-bottom: 3.1rem;  Platz für den Footer schaffen/ component nach oben drücken, so dass der footer nicht über diesem component liegt */
    /*margin-bottom: 0.5rem;  um etwas Abstand zu schaffen zwischen diesem comoponent und dem footer*/
    height: calc(100vh - var(--header-height) - var(--footer-height) - var(--toolbar-height)) !important;  /* die rest höhe diesem component geben */

    :global(.wx-upload-area) {
      overflow-y: hidden !important;
    }
}
</style>