<script lang="ts">
	import { apiFetch } from "$lib/index";
	import { adminStore } from "$lib/state/admin.state.svelte";

	interface SharedLink {
		id: string;
		token: string;
		file_name: string;
		created_by_username: string;
		created_by_email: string;
		created_at: string;
		expires_at?: string | null;
	}

	let loading = $state(true);
	let originalLinks = $state<SharedLink[]>([]);
	let searchQuery = $state("");
	let debouncedSearch = $state("");
	let searchTimeout: ReturnType<typeof setTimeout>;

	// runs everytime a variable inside it changes
	// searchQuerry changes --> timer reset --> set timer --> if searchQuery changes again timer is reset again at the beginning or if not the say now you can search
	// return is just a saftey clean up for consistency
	$effect(() => {
		if (adminStore.isLinksStale()) {
			loadData();
		} else {
			loading = false;
		}

		// it does nothing but is very important without the search would work
		// it is because the $effect only runs if a variable which is read
		// and because we only declare searchQuery in a asynchronus function it doesnt realise
		searchQuery;
		// kills the old timer if the input of the search changes
		clearTimeout(searchTimeout);

		// starts timer
		searchTimeout = setTimeout(() => {
			// after 300ms we say now you can execute a search through the list
			// this is so when a fast typer types the function doesnt run 100 times because the search is a heavy function
			debouncedSearch = searchQuery;
		}, 300);

		// clean up
		return () => clearTimeout(searchTimeout);
	});

	let links = $derived.by<SharedLink[]>(() => {
		let list = [...adminStore.links];
		if (debouncedSearch.trim() !== "") {
			const query = debouncedSearch.toLowerCase();
			list = list.filter(
				(link) =>
					// search by username
					link.created_by_username.toLowerCase().includes(query) ||
					// search by email
					link.created_by_email.toLowerCase().includes(query) ||
					// search by file name
					(link.file_name?.toLowerCase().includes(query) ?? false)
			);
		}
		return list;
	});

	async function loadData() {
		try {
			loading = true;
			const response = await apiFetch("http://localhost:3000/admin/getSharedLinks");
			if (response.ok) {
				const data = await response.json();
				adminStore.links = data;
				adminStore.linksLastFetched = Date.now();
			} else throw new Error(response.statusText);
		} catch (error) {
			console.error("load shared links failed:", error);
		} finally {
			loading = false;
		}
	}
	// revoke/ delete
	async function revokeAccess(id: string) {
		try {
			console.log(`delete id: ${id}`);
			const response = await apiFetch(`http://localhost:3000/admin/delete-link/${id}`, {
				method: "DELETE",
				credentials: "include"
			});
			if (response.ok) {
				const data = await response.json();
				console.log(data);
				links = links.filter((l) => l.id !== id);
			} else throw new Error(response.statusText);
		} catch (error) {
			console.log("delete shared link failed: " + error);
		}
	}

	const baseUrl = "example.com/share/";
	function copyFullUrl(token: string) {
		const fullUrl = `${window.location.origin}/share/${token}`; //! watch out window.location thing replace with website url when deployed-------------------------------
		navigator.clipboard.writeText(fullUrl);
	}

	const formatDate = (dateStr: string | null | undefined) => {
		if (!dateStr) return "NEVER";
		return new Date(dateStr)
			.toLocaleString("de-DE", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
				hour12: false
			})
			.replace(",", " —"); // longer than - to make it more visible
	};
</script>

<div class="admin-container">
	<div class="header-section">
		<div class="header-left">
			<h1>Shared Links</h1>
			<div class="badge">LINK_DISTRIBUTION_NODE</div>
			<button class="reload-btn" onclick={loadData} title="Resync Database">
				<span class="icon">↻</span> RELOAD_DATA
			</button>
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
							<div class="user-details">
								<span class="creator-name">{link.created_by_username}</span>
								<span class="creator-email">{link.created_by_email}</span>
							</div>
						</div>
						<div class="date-section">
							<div class="date-row">
								<span class="mini-label">CREATED:</span>
								<span class="date-val">{formatDate(link.created_at)}</span>
							</div>
							<div class="date-row">
								<span class="mini-label">EXPIRES:</span>
								<span class="date-val" class:is-permanent={!link.expires_at}>
									{link.expires_at ? formatDate(link.expires_at) : "NEVER"}
								</span>
							</div>
						</div>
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
	:global(*) {
		scrollbar-width: thin;
		scrollbar-color: #333338 transparent;
	}
	:global(*::-webkit-scrollbar) {
		width: 4px;
	}
	:global(*::-webkit-scrollbar-thumb) {
		background: #333338;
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
	.date-section {
		margin-top: 12px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.date-row {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.75rem;
	}
	.mini-label {
		color: #666;
		font-family: "JetBrains Mono", monospace;
		width: 65px;
	}
	.date-val {
		color: #aaa;
	}
	.is-permanent {
		color: #f39c12;
		font-weight: bold;
		letter-spacing: 0.5px;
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
		background: rgba(255, 85, 85, 0.1);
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
		background: #ff5555;
		color: #fff;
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
	.creator-name,
	.creator-email {
		color: #ffaa00;
		background: rgba(255, 170, 0, 0.05);
		padding: 2px 6px;
		border-radius: 4px;
	}
	.badge,
	.reload-btn {
		font-family: "JetBrains Mono", monospace;
		font-size: 0.7rem;
		padding: 0 10px;
		height: 24px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 4px;
		border: 1px solid rgba(255, 170, 0, 0.3);
		background: rgba(255, 170, 0, 0.1);
		color: #ffaa00;
		white-space: nowrap;
	}
	.reload-btn {
		cursor: pointer;
		transition: all 0.2s ease;
		margin-left: 15px;
		gap: 6px;
		outline: none;
		line-height: 1;
	}
	.reload-btn:hover {
		background: rgba(255, 166, 0, 0.15);
		border-color: #ffa600;
	}
	.reload-btn:active {
		transform: translateY(1px);
	}
	.icon {
		font-size: 1rem;
	}
</style>
