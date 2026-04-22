<script lang="ts">
	import SvelteMarkdown from "@humanspeak/svelte-markdown";
	import { onMount } from "svelte";
	import { page } from "$app/state";

	// no email beacause public
	interface SharedLink {
		id: string;
		token: string;
		file_name: string;
		path: string;
		content: string;
		created_by_username: string;
		created_at: string;
		expires_at?: string | null;
	}
	let link = $state<SharedLink | null>(null);
	let loading = $state(true);
	let error = $state(false);

	onMount(async () => {
		try {
			const token = page.params.token; // gets the 64 character token from url
			console.log("okokokokok");
			const response = await fetch(`http://localhost:3000/share/${token}`, {
				method: "GET",
				headers: { "Content-Type": "application/json" }
			});
			if (response.ok) {
				const data = await response.json();
				console.log(data.link);
				link = {
					...data.link,
					content: data.content,
					// fallback but shouldnt happen because file should be able to be created without a name and database doesnt accept null as filename
					file_name: data.link.file_name || "Untitled"
				};
			} else {
				error = true;
			}
		} catch (e) {
			console.log(e);
			error = true;
		} finally {
			loading = false;
		}
	});
	const formatEU = (dateStr: string | undefined | null) => {
		if (!dateStr) return "Never";
		return new Date(dateStr)
			.toLocaleString("de-DE", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit"
			})
			.replace(",", " —"); // longer than - to make it more visible
	};
</script>

<svelte:head>
	<title>{link?.file_name || "Shared File"}</title>
</svelte:head>

<main class="shared-viewer">
	{#if error}
		<h1>Link Expired or Invalid</h1>
		<p>This shared link is no longer available.</p>
	{:else if loading}
		<p class="dot-loader">Loading</p>
	{:else if link}
		<div class="public-viewer">
			<div class="meta-info">
				<div class="meta-item">
					<span class="label">Author:</span>
					<span class="value">{link.created_by_username}</span>
				</div>
				<div class="meta-item">
					<span class="label">Created:</span>
					<span class="value">{formatEU(link.created_at)}</span>
				</div>
				<div class="meta-item">
					<span class="label">Expires:</span>
					<span class="value">{formatEU(link.expires_at)}</span>
				</div>
			</div>
			<div class="file-content">
				<header class="file-name">
					<h1>{link.file_name}</h1>
				</header>
				<article class="markdown-body">
					<SvelteMarkdown source={link.content} />
				</article>
			</div>
		</div>
	{:else}
		<p>Link not found.</p>
	{/if}
</main>

<style>
	:global(html) {
		color-scheme: dark;
	}
	:global(::-webkit-scrollbar) {
		width: 12px;
	}
	:global(::-webkit-scrollbar-track) {
		background: #161618;
	}
	:global(::-webkit-scrollbar-thumb) {
		background: #333;
		border-radius: 6px;
		border: 3px solid #161618;
	}
	:global(::-webkit-scrollbar-thumb:hover) {
		background: #444;
	}
	.shared-viewer {
		margin: 0 auto;
		padding: 20px 20px;
		font-family: sans-serif;
	}
	.meta-info {
		display: flex;
		gap: 20px;
		background: #1e1e20;
		padding: 10px 15px;
		border-radius: 4px;
		font-size: 0.85rem;
		margin-bottom: 20px;
		border: 1px solid #333;
		font-family: "JetBrains Mono", monospace;
	}
	.label {
		color: #888;
		margin-right: 5px;
	}
	.value {
		color: #f39c12;
	}
	.file-content {
		width: 92%;
		margin: 2rem auto;
	}
	.file-name h1 {
		align-items: center;
		font-weight: bold;
		font-size: 2.5rem;
		line-height: 1;
		display: block;
		color: #ffffff;
		padding-bottom: 10px;
		border-bottom: 2px solid #333;
		height: fit-content;
	}
	.markdown-body {
		word-break: break-all;
		overflow-wrap: break-word;
		white-space: pre-wrap;
	}
	.dot-loader {
		font-family: "JetBrains Mono", monospace;
		color: #808080;
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		white-space: nowrap;
		font-weight: bold;
	}
	.dot-loader::after {
		content: "";
		position: absolute;
		width: 1.5em;
		text-align: left;
		animation: dots 1.5s steps(4, end) infinite;
	}
	@keyframes dots {
		0%,
		20% {
			content: ".";
		}
		40% {
			content: "..";
		}
		60% {
			content: "...";
		}
		80%,
		100% {
			content: "";
		}
	}
</style>
