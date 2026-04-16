<script lang="ts">
	import { onMount } from "svelte";
	import { apiFetch } from "$lib/index";

	interface SharedLink {
		id: string;
		token: string;
		created_at: string;
		file_name: string;
		path: string;
		created_by: string;
	}

	let links = $state<SharedLink[]>([]);
	let loading = $state(true);

	let originalLinks = $state<SharedLink[]>([]);
	let searchQuery = $state("");
	let debouncedSearch = $state("");
	let searchTimeout: number;

	onMount(async () => {
		try {
			const response = await apiFetch("http://localhost:3000/admin/getSharedLinks");
			if (response.ok) {
				links = await response.json();
				console.log(links);
			}
		} catch (error) {
			console.error("LOAD_ERROR:", error);
		} finally {
			loading = false;
		}
	});

	function revokeAccess(id: string) {
		console.log(`REVOKE_ID: ${id}`);
		links = links.filter((l) => l.id !== id);
	}

	const baseUrl = "example.com/share/";
	function copyFullUrl(token: string) {
		const fullUrl = `${window.location.origin}/share/${token}`; //! watch out window.location thing replace with website url -------------------------
		navigator.clipboard.writeText(fullUrl);
	}
</script>

<div class="admin-container">
	<div class="header-section">
		<div class="header-left">
			<h1>Shared Links</h1>
			<div class="badge">LINK_DISTRIBUTION_NODE</div>
		</div>
		<div class="search-wrapper">
			<span class="search-icon">⌕</span>
			<input type="text" placeholder="SEARCH_LINKS..." bind:value={searchQuery} />
		</div>
	</div>
	{#if loading}
		<div class="loading-state">
			<div class="spinner"></div>
			<span>SYNCING_RECORDS...</span>
		</div>
	{:else if links.length === 0}
		<div class="empty-state">
			<p>NO_ACTIVE_SHARES_FOUND</p>
		</div>
	{:else}
		<div class="links-grid">
			{#each links as link}
				<div class="link-item">
					<div class="item-info">
						<div class="file-row">
							<span class="file-icon">📄</span>
							<span class="file-name">{link.file_name || "unnamed_file"}</span>
						</div>
						<div class="creator-info">
							<span class="label">CREATED_BY:</span>
							<span class="creator-name">{link.created_by}</span>
						</div>
						<span class="timestamp">
							{new Date(link.created_at).toLocaleDateString("de-DE")} —
							{new Date(link.created_at).toLocaleTimeString("de-DE", {
								hour: "2-digit",
								minute: "2-digit",
								hour12: false
							})}
						</span>
					</div>
					<div class="url-container">
						<div class="url-path-scroll">
							<span class="full-url">{baseUrl}{link.token}</span>
						</div>
						<button class="action-icon-btn" onclick={() => copyFullUrl(link.token)} title="Copy URL"> COPY </button>
					</div>
					<button class="revoke-btn" onclick={() => revokeAccess(link.id)}> REVOKE ACCESS </button>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	:global(body) {
		background-color: #0a0a0a;
		margin: 0;
	}
	.admin-container {
		font-family: "JetBrains Mono", monospace;
		color: #e0e0e0;
		padding: 40px;
		max-width: 1100px;
		margin: 0 auto;
	}

	h1 {
		font-size: 1.5rem;
		font-weight: 500;
		margin: 0;
		letter-spacing: -1px;
	}
	.badge {
		font-size: 0.65rem;
		background: rgba(255, 170, 0, 0.1);
		color: #ffaa00;
		padding: 4px 8px;
		border: 1px solid rgba(255, 170, 0, 0.3);
		border-radius: 4px;
	}
	.links-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 20px;
	}
	.link-item {
		background: rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 12px;
		padding: 24px;
		display: flex;
		flex-direction: column;
		gap: 20px;
		transition:
			border-color 0.2s ease,
			background 0.2s ease;
		box-sizing: border-box;
	}
	.link-item:hover {
		border-color: rgba(255, 170, 0, 0.6);
		background: rgba(255, 255, 255, 0.05);
	}
	.file-row {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 4px;
	}
	.file-icon {
		font-size: 1.2rem;
		opacity: 0.7;
	}
	.file-name {
		font-size: 1rem;
		font-weight: 600;
		color: #ffffff;
	}
	.timestamp {
		font-size: 0.75rem;
		color: #666;
	}
	.url-container {
		background: #000000;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 8px;
		padding: 10px 12px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.url-path-scroll {
		flex: 1;
		overflow-x: auto;
		white-space: nowrap;
		scrollbar-width: thin;
		scrollbar-color: #333 transparent;
	}
	.url-path-scroll::-webkit-scrollbar {
		height: 4px;
	}
	.url-path-scroll::-webkit-scrollbar-track {
		background: transparent;
	}
	.url-path-scroll::-webkit-scrollbar-thumb {
		background: #333;
		border-radius: 10px;
	}
	.full-url {
		font-size: 0.8rem;
		color: #ffaa00;
	}
	.action-icon-btn {
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.1);
		color: #ccc;
		font-family: inherit;
		font-size: 0.65rem;
		padding: 4px 8px;
		cursor: pointer;
		border-radius: 4px;
		flex-shrink: 0;
	}
	.action-icon-btn:hover {
		background: #ffaa00;
		color: #000;
		border-color: #ffaa00;
	}
	.revoke-btn {
		background: transparent;
		border: 1px solid rgba(255, 85, 85, 0.3);
		color: #ff5555;
		font-family: inherit;
		font-weight: 600;
		font-size: 0.75rem;
		padding: 12px;
		border-radius: 8px;
		cursor: pointer;
		transition: all 0.2s;
		letter-spacing: 1px;
	}
	.revoke-btn:hover {
		background: rgba(255, 85, 85, 0.1);
		border-color: #ff5555;
	}
	.loading-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 200px;
		border: 1px dashed rgba(255, 255, 255, 0.1);
		border-radius: 12px;
		color: #666;
	}
	.spinner {
		width: 20px;
		height: 20px;
		border: 2px solid rgba(255, 170, 0, 0.1);
		border-top-color: #ffaa00;
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 10px;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	.header-section {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 20px;
		margin-bottom: 40px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
		padding-bottom: 20px;
	}
	.header-left {
		display: flex;
		align-items: center;
		gap: 20px;
	}
	.search-wrapper {
		position: relative;
		display: flex;
		align-items: center;
	}
	.search-wrapper input {
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 6px;
		padding: 8px 12px 8px 35px;
		color: #fff;
		font-family: "JetBrains Mono", monospace;
		font-size: 0.8rem;
		width: 250px;
		transition: all 0.2s;
	}
	.search-wrapper input:focus {
		outline: none;
		border-color: #ffaa00;
		background: rgba(255, 170, 0, 0.05);
		box-shadow: 0 0 15px rgba(255, 170, 0, 0.1);
	}
	.search-icon {
		position: absolute;
		left: 12px;
		color: #666;
		font-size: 1.1rem;
		pointer-events: none;
	}
	.creator-info {
		margin-top: 4px;
		font-size: 0.7rem;
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.label {
		color: #666;
		font-weight: bold;
	}
	.creator-name {
		color: #ffaa00;
		background: rgba(255, 170, 0, 0.05);
		padding: 2px 6px;
		border-radius: 4px;
	}
</style>
