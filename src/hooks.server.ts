/* 
i dont know how to use this the right way 
because i have a 404 page and a login popup
import { redirect } from '@sveltejs/kit';

export async function handle({ event, resolve }) {
	const session = event.cookies.get('session');
	const path = event.url.pathname;

	if (path.startsWith('/auth') || path.startsWith('/api')) {
		return await resolve(event);
	}

	const publicPaths = ['/', '/impressum', '/datenschutz', '/login', '/register'];
	const test = ['/uploader', '/editor'];
	const isPublic = publicPaths.includes(path);

	if (!isPublic && !session) {
		console.log('Blocking access to:', path);
		throw redirect(303, '/');
	}

	return await resolve(event);
}
*/
