<script lang="ts">
	import { onMount } from "svelte";
	import { apiFetch } from "$lib";
  import { authPopup } from "$lib/authStore"; 
  // props
	let { children } = $props();
	let isAuthenticated = $state(false);
	let isLoading = $state(true);

	onMount(async () => {
		try {
      const response = await apiFetch("http://localhost:3000/auth/verify", {
				method: "GET",
				credentials: "include"
			});
      const data = await response.json();
			if (response.ok && data.authenticated === true) {
				isAuthenticated = true;
			} else throw new Error("response nok or authenicated false");
		} catch (error) {
			console.error("auth check failed:", error);
			authPopup.set({ 
				show: true, 
				message: "you need to be logged in to get access!!" 
			});
		} finally {
			isLoading = false;
		}
	});
</script>

{#if isLoading}
  <div class="loading-screen">
    <span class="dot-loader">verifying session</span>
  </div>
{:else if isAuthenticated}
  {@render children()}
{/if}

<style>
  .loading-screen {
    position: fixed;
    inset: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    background-color: var(--willow-surface, #000);
    z-index: 9999;
  }
  .dot-loader {
    font-family: "JetBrains Mono", monospace;
    color: #808080;
    font-size: 3.5rem;
    font-weight: bold;
    text-transform: lowercase;
    position: relative;
    white-space: nowrap;
    letter-spacing: -0.05em;
  }
  .dot-loader::after {
    content: "";
    position: absolute;
    width: 2em;
    text-align: left;
    padding-left: 0.1em;
    animation: dots 1.5s steps(4, end) infinite;
  }
  @keyframes dots {
    0%, 20% { content: "."; }
    40% { content: ".."; }
    60% { content: "..."; }
    80%, 100% { content: ""; }
  }
</style>