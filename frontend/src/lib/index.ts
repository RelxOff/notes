// place files you want to import through the `$lib` alias in this folder.
import { authPopup, triggerLoginPopup } from "./authStore";
import { badGatewayMeme, triggerBadGateway } from "./memeStore";
import { get } from "svelte/store";
import { showError } from "$lib/PopUp/Error/errorStore";

// backend url/ domain (need to change in production)
const BACKEND_URL = "http://localhost:3000"; //! change if deployed

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
	try {
		options.credentials = "include";

		// if the endpoint starts with http then thats the url but if it doesnt base url is added
		const url = endpoint.startsWith("http") ? endpoint : `${BACKEND_URL}${endpoint}`;

		let response = await fetch(url, options);

		// calling something await/ async from inside a switch is tricky
		if (response.status === 401) {
			//if (true) {// <-- test
			const clone = response.clone();
			// so if the returned object isnt able to become json it wont go to catch
			// but if .catch(() => ({})); not there it would go to catch and maybe not show things like the bad gateway etc
			const data = await clone.json().catch(() => ({}));
			console.log("--------------------------- result if expired --------------------------");
			console.log(data);
			console.log(data.error);
			if (data.status === "EXPIRED" || data.status === "UNAUTHENTICATED") {
				//if (true) { // <-- test
				console.log("token expired trying to create a new one!!");
				const refreshRes = await fetch(`${BACKEND_URL}/supabase-auth/refresh`, {
					method: "POST",
					credentials: "include"
				});
				//console.log(refreshRes);
				if (refreshRes.ok) {
					console.log("refresh successfull now trying original reuqest again");
					// retry request with new token
					response = await fetch(url, options);
				} else {
					const currentPopupState = get(authPopup);
					if (!currentPopupState.show) {
						// open popup if it isnt already
						triggerLoginPopup("no permission | session error");
					}
				}
			}
		}

		//const test = 502; // <-- for testing
		switch (true) {
			case response.status === 401 || response.status === 403: {
				// {} needed so you can declare a var in a case
				console.log("no permission | session error:", response.statusText, response.url);
				// check if popup is already open
				const currentPopupState = get(authPopup);
				if (!currentPopupState.show) {
					// open popup if it isnt already
					triggerLoginPopup("no permission | session error");
				}
				break;
			}

			case (response.status >= 500 && response.status <= 501) || (response.status >= 503 && response.status <= 599):
				console.log("server error:", response.statusText, response.url);
				break;

			case response.status === 502: {
				//test === 502: { //<-- for testing
				console.log("bad gateway:", response.statusText, response.url);
				const badGatewayState = get(badGatewayMeme);
				if (!badGatewayState.show) {
					// open popup if it isnt already
					triggerBadGateway();
				}
				break;
			}

			case response.status === 404:
				console.error("not found");
				console.log("site not found:", response.statusText, response.url);
				break;

			case response.status >= 200 && response.status <= 299:
				console.log("status ok: \n" + response.statusText, response.url); // + so no space after new line
				console.log("status:", response.status);
				break;

			case response.status === 429:
				// get vars from header
				const retryAfter = response.headers.get("Retry-After");
				const ratelimitReset = response.headers.get("RateLimit-Reset");

				// define how many seconds
				let waitTime = 30;
				if (retryAfter) {
					waitTime = parseInt(retryAfter, 10);
				} else if (ratelimitReset) {
					waitTime = parseInt(ratelimitReset, 10);
				}
				// the function returns a promis so only after the popup is closed does the page reload
				await showError(
					`too many requests. system cooling down for ${waitTime} seconds.`,
					"rate limit hit",
					true,
					waitTime
				);
				break;

			default:
				console.error("unknown error/ other error", response.status);
		}

		return response;
	} catch (error) {
		console.error("fetch error: ", error);
		throw error;
	}
}
