// store is a shared state with remote control for data
import { writable } from 'svelte/store';
import badGateway from './assets/502-bad-gateway-meme.png';

export const badGatewayMeme = writable({
	show: false,
	image: badGateway
});

export function triggerBadGateway() {
	badGatewayMeme.update((n) => ({ ...n, show: true }));
}
