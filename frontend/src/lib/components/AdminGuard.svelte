<script lang="ts">
	import { onMount } from "svelte";
	import { goto } from "$app/navigation";
	import { apiFetch } from "$lib";

	let { children } = $props();
	let isAdmin = $state(false);
	let loading = $state(true);
	onMount(async () => {
		try {
			console.log("test");
			const response = await apiFetch("http://localhost:3000/auth/verify", {
				method: "GET",
				credentials: "include"
			});
			const data = await response.json();
			if (response.ok) {
				if (data.authenticated && data.role === "admin") {
					isAdmin = true;
				} else {
					goto("/");
				}
			}
		} catch (error) {
			goto("/login");
		} finally {
			loading = false;
		}
	});
</script>

{#if loading}
	<div class="loading-screen">VERIFYING_ADMIN_ACCESS...</div>
{:else if isAdmin}
	{@render children()}
{/if}

<style>
	.loading-screen {
		font-family: "JetBrains Mono";
		color: #555;
		padding: 20px;
	}
</style>
