// store is a shared state with remote control for data
import { writable } from 'svelte/store';

// global object (writable = not only readable)
export const authPopup = writable({
	// defeault values of the var when created (like c#)
	show: false,
	message: ''
});

export function triggerLoginPopup(msg = 'session expired. pls login again') {
	authPopup.set({ show: true, message: msg });
}
