// place files you want to import through the `$lib` alias in this folder.
import { authPopup, triggerLoginPopup } from './authStore';
import { get } from 'svelte/store';

// backend url/ domain (need to change in production)
const BACKEND_URL = 'http://localhost:3000';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
	try {
		options.credentials = 'include';

		// if the endpoint starts with http then thats the url but if it doesnt base url is added
		const url = endpoint.startsWith('http') ? endpoint : `${BACKEND_URL}${endpoint}`;

		const response = await fetch(url, options);

		if (response.status === 401) {
			// check if popup is already open
			const currentPopupState = get(authPopup);

			if (!currentPopupState.show) {
				// open popup if it isnt already
				triggerLoginPopup();
			}
			return response;
		}

		return response;
	} catch (error) {
		console.error('fetch error: ', error);
		throw error;
	}
}
