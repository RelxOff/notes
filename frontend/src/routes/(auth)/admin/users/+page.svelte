<script lang="ts">
	import { onMount } from "svelte";
	import { apiFetch } from "$lib";
	import { adminStore } from "$lib/state/admin.state.svelte";

	interface User {
		id: string;
		username: string;
		email: string;
		created_at: string;
		role: "admin" | "edit" | "view";
	}

	let originalUsers = $state<User[]>([]);

	let loading = $state(true);

	let activeDropdownId = $state<string | null>(null);
	/* ------------------------------------------------------------------------------------------------------------------------------------------------------------------ */

	type SortableKey = "username" | "email" | "created_at";
	const AllUserRoles = ["admin", "edit", "view"] as const;

	type UserRole = (typeof AllUserRoles)[number];

	let isFilterOpen = $state(false);
	let activeFilters = $state<UserRole[]>([]);
	let currentSortKey = $state<SortableKey>("created_at");
	let isAscending = $state(false);

	let searchQuery = $state("");
	let debouncedSearch = $state("");
	let searchTimeout: ReturnType<typeof setTimeout>;

	function handleSort(key: SortableKey) {
		if (currentSortKey === key) {
			isAscending = !isAscending;
		} else {
			currentSortKey = key;
			isAscending = true;
		}
		console.log(`[SORT]: ${key.toUpperCase()} | ${isAscending ? "ASC" : "DESC"}`);
	}

	function toggleFilter(role: "admin" | "edit" | "view") {
		// checks if the selected role is already selected if its already in the list then it removes it and if not it adds it
		// true --> remove from filter list
		// false --> add to filter list
		if (activeFilters.includes(role)) {
			activeFilters = activeFilters.filter((r) => r !== role);
		} else {
			activeFilters = [...activeFilters, role];
		}

		const logLabel = activeFilters.length === 0 ? "ALL" : activeFilters.join(" & ");
		console.log(`[FILTER]: Displaying ${logLabel}`);
	}

	// runs everytime a variable inside it changes
	// searchQuerry changes --> timer reset --> set timer --> if searchQuery changes again timer is reset again at the beginning or if not the say now you can search
	// return is just a saftey clean up for consistency
	$effect(() => {
		if (adminStore.isUsersStale()) {
			// if user chooses to reload page then the user should get the data again so he is up to date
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

	// derived means it executes the function each time one of the variables inside it has changed
	let users = $derived.by<User[]>(() => {
		let list = [...adminStore.users];

		if (debouncedSearch.trim() !== "") {
			const query = debouncedSearch.toLowerCase();
			list = list.filter(
				(user) => user.username.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
			);
		}

		// ---------------------------- start perms filter logic ----------------------------
		if (activeFilters.length > 0) {
			list = list.filter((user) => activeFilters.includes(user.role));
		}

		// begins with the first 2 objects of the array and says which comes first the order is saved in memory
		// but the next comparison is between the 2. and 3. object and
		// the 3. object gets put before or after the 2. object in the array in the memmory
		list.sort((a, b) => {
			// ---------------------------- start join date filter logic ------------------------------
			if (currentSortKey === "created_at") {
				const dateA = new Date(a.created_at).getTime();
				const dateB = new Date(b.created_at).getTime();
				// isAscending true = Oldest to Newest
				// isAscending false = Newest to Oldest
				return isAscending ? dateA - dateB : dateB - dateA;
			}
			// ---------------------------- end join date filter logic ------------------------------

			// ---------------------------- start username filter logic ------------------------------
			// ---------------------------- start email filter logic ------------------------------
			// a.[currentSortKey] --> a.username or a.email depends on what the current sort key is
			const valA = a[currentSortKey];
			const valB = b[currentSortKey];
			const comparison = valA.localeCompare(valB);
			// ---------------------------- end username filter logic ------------------------------
			// ---------------------------- end email filter logic ------------------------------
			return isAscending ? comparison : -comparison;
		});
		return list;
	});

	async function loadData() {
		try {
			loading = true;
			const response = await apiFetch("http://localhost:3000/admin/getUsers", {
				method: "GET",
				credentials: "include"
			});
			if (response.ok) {
				const data = await response.json();
				adminStore.users = data;
				adminStore.usersLastFetched = Date.now();
			}
		} catch (error) {
			console.error("Failed to fetch users:", error);
		} finally {
			loading = false;
		}
	}

	/* ------------------------------------------------------------------------------------------------------------------------------------------------------------------ */
	onMount(() => {
		const closeMenu = () => {
			activeDropdownId = null;
			isFilterOpen = false;
		};

		window.addEventListener("click", closeMenu);

		return () => {
			window.removeEventListener("click", closeMenu);
		};
	});

	function toggleMenu(e: MouseEvent, id: string) {
		e.stopPropagation();
		activeDropdownId = activeDropdownId === id ? null : id;
	}
	function toggleFilterMenu(e: MouseEvent) {
		e.stopPropagation();
		isFilterOpen = !isFilterOpen;
	}
	function handleInsideClick(e: MouseEvent) {
		e.stopPropagation();
	}

	async function handleRoleChange(userId: string, newRole: "edit" | "view") {
		try {
			console.log(`CHANGED_ROLE: User ID [${userId}] is now assigned role [${newRole}]`);
			//const user = users.find((u) => u.id === userId);
			const user = users.find((u) => u.id === userId);
			if (user && user.role === newRole) {
				console.log("the role you selected is the same as before");
				activeDropdownId = null;
				return;
			}
			const response = await apiFetch(`http://localhost:3000/admin/change-user-role/${userId}`, {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": " application/json"
				},
				body: JSON.stringify({
					role: newRole
				})
			});
			const result = await response.json();
			if (response.ok) {
				if (user) {
					user.role = newRole;
					users = [...users];
					activeDropdownId = null;
				} else throw new Error("couldnt find user in object array");
			} else throw new Error(result.error);
		} catch (error) {
			console.error("Failed to fetch users:", error);
		} finally {
			activeDropdownId = null;
		}
	}
	async function deleteUser(userId: string) {
		try {
			//console.log(`delete ${userId}`);
			const response = await apiFetch(`http://localhost:3000/admin/delete-user/${userId}`, {
				method: "DELETE",
				credentials: "include"
			});
			const result = await response.json();
			if (response.ok) {
				console.log(result);
				// filter goes through every object in the array and the part which come after (user) => is the criteria if it is true then keep
				// so we want a specific id removed so every other doesnt match so !== but the id we want to be remove matches the id so !== is false therefore the object is removed
				// users = users.filter((user) => user.id !== userId);
				users = users.filter((user) => user.id !== userId);
			} else throw new Error(result.error);
		} catch (error) {
			console.error("Failed to fetch users:", error);
		}
	}

	function formatDate(dateStr: string) {
		const d = new Date(dateStr);
		return `${d.toLocaleDateString("de-DE")} — ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
	}
</script>

<div class="admin-container">
	<!-- ------------------------------------------------------------------------------------------------------------------------------------------------  -->
	<div class="header-section">
		<div class="header-left">
			<h1>User Database</h1>
			<div class="badge">SYSTEM_ACCESS_CONTROL</div>
			<button class="reload-btn" onclick={loadData} title="Resync Database">
				<span class="icon">↻</span> RELOAD_DATA
			</button>
		</div>
		<div class="search-wrapper">
			<span class="search-icon">⌕</span>
			<input type="text" placeholder="SEARCH_RECORDS..." bind:value={searchQuery} />
		</div>
	</div>
	{#if loading}
		<div class="loading-state">
			<div class="spinner"></div>
			<span>ACCESSING_ENCRYPTED_RECORDS...</span>
		</div>
	{:else}
		<div class="user-list">
			<div class="list-header">
				<button class="col header-sort-btn" onclick={() => handleSort("username")}>
					USERNAME
					<span class="sort-icon" class:active-sort={currentSortKey === "username"}>
						{currentSortKey === "username" ? (isAscending ? "▲" : "▼") : "▼"}
					</span>
				</button>
				<button class="col header-sort-btn" onclick={() => handleSort("email")}>
					EMAIL_ADDRESS
					<span class="sort-icon" class:active-sort={currentSortKey === "email"}>
						{currentSortKey === "email" ? (isAscending ? "▲" : "▼") : "▼"}
					</span>
				</button>
				<button class="col header-sort-btn" onclick={() => handleSort("created_at")}>
					JOIN_DATE
					<span class="sort-icon" class:active-sort={currentSortKey === "created_at"}>
						{currentSortKey === "created_at" ? (isAscending ? "▲" : "▼") : "▼"}
					</span>
				</button>
				<div class="col filter-cell">
					<span class="filter-label">PERMISSION_LEVEL</span>
					<div class="custom-multi-select">
						<button type="button" class="filter-trigger" onclick={toggleFilterMenu}>
							<span class="trigger-text">
								{activeFilters.length === 0 ? "ALL_PERMS" : activeFilters.join(", ").toUpperCase()}
							</span>
							<span class="chevron" class:rotated={isFilterOpen}>▼</span>
						</button>
						{#if isFilterOpen}
							<div class="filter-menu" onclick={handleInsideClick} role="presentation">
								{#each AllUserRoles as role}
									<label class="filter-item">
										<input type="checkbox" checked={activeFilters.includes(role)} onchange={() => toggleFilter(role)} />
										<span class="checkbox-custom"></span>
										{role.toUpperCase()}
									</label>
								{/each}
							</div>
						{/if}
					</div>
				</div>
				<span class="col-actions">OPERATIONS</span>
			</div>
			<!-- ------------------------------------------------------------------------------------------------------------------------------------------------  -->
			{#each users as user, i}
				<div class="user-row" class:last-row={i === users.length - 1}>
					<div class="col user-identity">
						<span class="avatar-icon">👤</span>
						<span class="username">{user.username}</span>
					</div>
					<div class="col email-cell">
						<span class="data-text">{user.email}</span>
					</div>
					<div class="col date-cell">
						<span class="data-text">{formatDate(user.created_at)}</span>
					</div>
					<div class="col role-cell">
						{#if user.role === "admin"}
							<div class="admin-tag">
								<span class="dot"></span> ADMIN_LEVEL
							</div>
						{:else}
							<div class="custom-select-container">
								<input type="hidden" name="role_{user.id}" id="role_{user.id}" value={user.role} />
								<button type="button" class="select-trigger" onclick={(e) => toggleMenu(e, user.id)}>
									{user.role.toUpperCase()}
									<span class="chevron" class:rotated={activeDropdownId === user.id}>▼</span>
								</button>
								{#if activeDropdownId === user.id}
									<div class="select-menu">
										<button type="button" class="menu-item" onclick={() => handleRoleChange(user.id, "edit")}>
											EDIT
										</button>
										<button type="button" class="menu-item" onclick={() => handleRoleChange(user.id, "view")}>
											VIEW
										</button>
									</div>
								{/if}
							</div>
						{/if}
					</div>

					<div class="col-actions">
						{#if user.role !== "admin"}
							<button type="button" class="delete-btn" onclick={() => deleteUser(user.id)}> DELETE USER </button>
						{/if}
					</div>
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
		max-width: 1200px;
		margin: 0 auto;
	}
	h1 {
		font-size: 1.5rem;
		font-weight: 500;
		margin: 0;
		letter-spacing: -1px;
	}
	.list-header {
		display: grid;
		grid-template-columns: 1.2fr 1.5fr 1.2fr 1fr 150px;
		padding: 15px 25px;
		align-items: center;
		background: rgba(255, 255, 255, 0.04);
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
		font-size: 0.7rem;
		color: #aaa;
		letter-spacing: 1px;
		font-weight: bold;
	}
	.user-list {
		background: rgba(255, 255, 255, 0.02);
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		display: flex;
		flex-direction: column;
	}
	.user-row {
		display: grid;
		grid-template-columns: 1.2fr 1.5fr 1.2fr 1fr 150px;
		padding: 20px 25px;
		align-items: center;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
		border-left: 2px solid transparent;
		transition: all 0.2s ease;
		background: transparent;
	}
	.last-row {
		border-bottom: none;
	}
	.user-row:hover {
		background: rgba(255, 255, 255, 0.04);
		border-left-color: #ffaa00;
	}
	/* idk how i feel about this 
  this is so the hover also has a round edge on the last user-row (user object displayed)*/
	.last-row:hover {
		border-bottom-left-radius: 12px;
	}
	.username {
		color: #fff;
		font-weight: 600;
		font-size: 0.95rem;
	}
	.data-text {
		color: #cecece;
		font-size: 0.85rem;
	}
	.custom-select-container {
		position: relative;
		width: 120px;
	}
	.select-trigger {
		width: 100%;
		background: #161618;
		color: #efefef;
		border: 1px solid rgba(255, 255, 255, 0.15);
		padding: 8px 12px;
		font-family: inherit;
		font-size: 0.8rem;
		border-radius: 6px;
		cursor: pointer;
		display: flex;
		justify-content: space-between;
		align-items: center;
		transition: border-color 0.2s;
	}
	.select-trigger:hover {
		border-color: #ffaa00;
	}
	.chevron {
		font-size: 0.7rem;
		color: #666;
		transition: transform 0.2s;
	}
	.chevron.rotated {
		transform: rotate(180deg);
	}
	.select-menu {
		position: absolute;
		z-index: 9999;
		top: calc(100% + 6px);
		left: 0;
		width: 100%;
		background: #161618;
		border: 1px solid #ffaa00;
		border-radius: 10px;
		box-shadow: 0 8px 20px rgba(0, 0, 0, 0.6);
	}
	.menu-item {
		width: 100%;
		padding: 10px 12px;
		background: transparent;
		border: none;
		color: #cecece;
		font-family: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background 0.2s,
			color 0.2s;
	}
	.menu-item:hover {
		background: rgba(255, 170, 0, 0.1);
		color: #ffaa00;
	}
	.admin-tag {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		color: #ffaa00;
		font-size: 0.75rem;
		background: rgba(255, 170, 0, 0.05);
		padding: 6px 12px;
		border-radius: 6px;
		border: 1px solid rgba(255, 170, 0, 0.2);
	}
	.dot {
		width: 6px;
		height: 6px;
		background: #ffaa00;
		border-radius: 50%;
		box-shadow: 0 0 8px #ffaa00;
	}
	.delete-btn {
		background: rgba(255, 85, 85, 0.1);
		border: 1px solid rgba(255, 85, 85, 0.3);
		color: #ff5555;
		font-family: inherit;
		font-weight: bold;
		font-size: 0.7rem;
		padding: 8px 14px;
		border-radius: 6px;
		cursor: pointer;
		transition: all 0.2s;
	}
	.delete-btn:hover {
		background: #ff5555;
		color: #fff;
		border-color: #ff5555;
	}
	.loading-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 300px;
		color: #666;
	}
	.spinner {
		width: 24px;
		height: 24px;
		border: 2px solid rgba(255, 170, 0, 0.1);
		border-top-color: #ffaa00;
		border-radius: 50%;
		animation: spin 1s linear infinite;
		margin-bottom: 15px;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	/* ---------------------------------------------------------------------------------------------------------------------------------- */
	.header-sort-btn {
		background: transparent;
		border: none;
		color: #aaa;
		font-family: inherit;
		font-size: 0.7rem;
		font-weight: bold;
		letter-spacing: 1px;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 8px;
		padding: 0;
		padding-left: 5px;
		width: 100%;
		transition: color 0.2s;
	}
	.header-sort-btn:hover {
		color: #ffaa00;
	}
	.sort-icon {
		font-size: 0.7rem;
		opacity: 0.3;
		transition: all 0.2s;
		color: #666;
	}
	.sort-icon.active-sort {
		opacity: 1;
		color: #ffaa00;
	}
	.filter-cell {
		padding-left: 5px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: fit-content;
	}
	.filter-label {
		font-size: 0.6rem;
		margin-bottom: 6px;
		color: #aaa;
		display: block;
	}
	.custom-multi-select {
		position: relative;
		width: 120px;
	}
	.trigger-text {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		margin-right: 5px;
	}
	.filter-trigger {
		width: 100%;
		background: #161618;
		color: #ffaa00;
		border: 1px solid rgba(255, 170, 0, 0.3);
		padding: 6px 10px;
		border-radius: 4px;
		cursor: pointer;
		font-family: inherit;
		font-size: 0.65rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.filter-menu {
		position: absolute;
		top: 100%;
		left: 0;
		width: 140px;
		background: #1a1a1c;
		border: 1px solid #ffaa00;
		border-radius: 4px;
		padding: 10px;
		z-index: 200;
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8);
	}
	.filter-item {
		display: flex;
		align-items: center;
		gap: 10px;
		color: #cecece;
		font-size: 0.75rem;
		padding: 5px 0;
		cursor: pointer;
		transition: color 0.2s;
	}
	.filter-item:hover {
		color: #fff;
	}
	.filter-item input[type="checkbox"] {
		appearance: none;
		width: 14px;
		height: 14px;
		border: 1px solid #666;
		border-radius: 2px;
		background: transparent;
		cursor: pointer;
		position: relative;
	}
	.filter-item input[type="checkbox"]:checked {
		background: #ffaa00;
		border-color: #ffaa00;
	}
	.filter-item input[type="checkbox"]:checked::after {
		content: "✓";
		position: absolute;
		top: -2px;
		left: 2px;
		color: #000;
		font-size: 10px;
		font-weight: bold;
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
	.col-actions {
		padding-left: 15%;
	}
</style>
