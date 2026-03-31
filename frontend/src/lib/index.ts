// place files you want to import through the `$lib` alias in this folder.
import { authPopup, triggerLoginPopup } from './authStore';
import { badGatewayMeme, triggerBadGateway } from './memeStore';
import { get } from 'svelte/store';

// backend url/ domain (need to change in production)
const BACKEND_URL = 'http://localhost:3000';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
	try {
		options.credentials = 'include';

		// if the endpoint starts with http then thats the url but if it doesnt base url is added
		const url = endpoint.startsWith('http') ? endpoint : `${BACKEND_URL}${endpoint}`;

		const response = await fetch(url, options);
		//const test = 502; // <-- for testing
		switch (true) {
			case response.status === 401 || response.status === 403: {
				// {} needed so you can declare a var in a case
				console.log('no permission | session error:', response.statusText, response.url);
				// check if popup is already open
				const currentPopupState = get(authPopup);
				if (!currentPopupState.show) {
					// open popup if it isnt already
					triggerLoginPopup('no permission | session error');
				}
				break;
			}

			case (response.status >= 500 && response.status <= 501) ||
				(response.status >= 503 && response.status <= 599):
				console.log('server error:', response.statusText, response.url);
				//alert('server error!! oh no');
				break;

			case response.status === 502: {
				//test === 502: { //<-- for testing
				console.log('bad gateway:', response.statusText, response.url);
				const badGatewayState = get(badGatewayMeme);
				if (!badGatewayState.show) {
					// open popup if it isnt already
					triggerBadGateway();
				}
				break;
			}

			case response.status === 404:
				console.error('not found');
				console.log('site not found:', response.statusText, response.url);
				break;

			case response.status >= 200 && response.status <= 299:
				console.log('status ok: \n' + response.statusText, response.url); // + so no space after new line
				console.log('status:', response.status);
				break;

			default:
				console.error('unknown error/ other error', response.status);
		}

		return response;
	} catch (error) {
		console.error('fetch error: ', error);
		throw error;
	}
}
