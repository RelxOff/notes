interface User {
	id: string;
	username: string;
	email: string;
	created_at: string;
	role: "admin" | "edit" | "view";
}
interface SharedLink {
	id: string;
	token: string;
	file_name: string;
	created_by_username: string;
	created_by_email: string;
	created_at: string;
	expires_at?: string | null;
}

export const adminStore = $state({
	users: [] as User[],
	usersLastFetched: 0,

	links: [] as SharedLink[],
	linksLastFetched: 0,

	isUsersStale() {
		return this.users.length === 0 || Date.now() - this.usersLastFetched > 300000;
	},
	isLinksStale() {
		return this.links.length === 0 || Date.now() - this.linksLastFetched > 300000;
	}
});
