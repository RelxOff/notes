// src/lib/stores/errorStore.js
import { writable } from 'svelte/store';

const DEFAULT_MEME = '/images/502-bad-gateway-meme.png';
export const badGatewayMeme = writable({
	show: false,
	image: DEFAULT_MEME
});

export function triggerBadGateway() {
	badGatewayMeme.update((n) => ({ ...n, show: true }));
}
