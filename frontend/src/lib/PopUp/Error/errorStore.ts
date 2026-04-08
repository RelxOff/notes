import { writable } from "svelte/store";

export const errorPopup = writable({
	show: false,
	title: "",
	message: "",
	retryIn: 0,
	isRetry: false
});

export function showError(message: string, title: string = "Error", isRetry: boolean = false, customSeconds?: number) {
	return new Promise<void>((resolve) => {
		// return promise because in the switch case in index where apiFetch is a response is expected to return
		let seconds: number;

		if (isRetry) {
			// check if custom seconds is given if not then do 30 seconds
			if (customSeconds !== undefined && customSeconds !== null) {
				seconds = customSeconds;
			} else {
				seconds = 30;
			}
			const interval = setInterval(() => {
				seconds -= 1;
				errorPopup.update((s) => ({ ...s, retryIn: seconds }));

				if (seconds <= 0) {
					clearInterval(interval);
					errorPopup.set({ show: false, title: "", message: "", retryIn: 0, isRetry: false });

					if (typeof window !== "undefined") {
						window.location.reload();
					}
					resolve();
				}
			}, 1000);
		} else {
			// if its not a retry seconds is 0
			seconds = 0;
			resolve(); // if no waiting let the app go on so things can change in background
		}
		errorPopup.set({ show: true, title, message, retryIn: seconds, isRetry });
	});
}
