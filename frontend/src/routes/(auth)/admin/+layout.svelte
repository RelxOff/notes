<script lang="ts">
	import AdminGuard from "$lib/components/AdminGuard.svelte";
	import { page } from "$app/state";

	let { children } = $props();
	const isActive = (path: string) => page.url.pathname === path;
</script>

<AdminGuard>
	<div class="admin-wrapper">
		<header class="admin-nav">
			<div class="nav-group">
				<a href="/" class="nav-btn">WEBSITE_HOME</a>
				<div class="separator">|</div>
				<a href="/admin" class="nav-btn" class:active={isActive("/admin")}>ADMIN_DASH</a>
				<a href="/admin/users" class="nav-btn" class:active={isActive("/admin/users")}>USERS</a>
				<a href="/admin/shared" class="nav-btn" class:active={isActive("/admin/shared")}>SHARED_PAGES</a>
			</div>
			<div class="user-info">
				<span>ADMIN_MODE</span>
			</div>
		</header>
		<main class="admin-content">
			{@render children()}
		</main>
	</div>
</AdminGuard>

<style>
	.admin-nav {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0 2rem;
		height: 60px;
		background: #252525;
		border-bottom: 1px solid #333;
		font-family: "JetBrains Mono", monospace;
	}
	.nav-group {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	.nav-btn {
		color: #838383;
		text-decoration: none;
		font-size: 0.85rem;
		padding: 5px 10px;
		border: 1px solid transparent;
		transition: all 0.2s;
	}
	.nav-btn:hover {
		color: #fff;
	}
	.nav-btn.active {
		color: #ffaa00;
		border: 1px solid #ffaa00;
	}
	.separator {
		color: #838383;
		margin: 0 5px;
	}
	.user-info {
		color: #ffffff;
		background-color: #ff5555;
		font-size: 0.7rem;
		padding: 2px 6px;
	}
	.admin-content {
		padding: 2rem;
	}
</style>
