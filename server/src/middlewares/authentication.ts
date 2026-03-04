import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { IJWTData } from '../interfaces/interface';
import * as dotenv from 'dotenv';
import { throwError } from './errorHandler.js';
import { error } from 'console';
import { supabase } from '..';

dotenv.config();

export default async function authorizeMe(req: Request, res: Response, next: NextFunction) {
	try {
		if (req.method === 'OPTIONS') {
			return next();
		}
		//check header
		const authHeader = req.headers.authorization;

		if (!authHeader || authHeader === null || authHeader === '' || authHeader === 'null') {
			return throwError('authenticationMiddleware', 'No token provided ' + error, 401, res);
		}

		// split header (split token from name)
		const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
		// console.log('Authorization Header:', authHeader);
		// console.log('Extracted Token:', token);
		if (!token) {
			return throwError('authenticationMiddleware', 'No token provided ' + error, 401, res);
		}

		// verify token with .env
		console.log(process.env.PRIVATE_JWT_SECRET as string);
		const jwtData = jwt.verify(token, process.env.PRIVATE_JWT_SECRET as string);
		console.log('Decoded JWT Data:', jwtData);
		const username = (jwtData as IJWTData).username;

		// check if decoded has correct username
		const usernameDB: string | undefined = (
			await supabase.from('users').select('user_name').eq('user_name', username).single()
		).data?.user_name;
		// check username
		if (!usernameDB || usernameDB === null || usernameDB === undefined || usernameDB === 'null') {
			return throwError(
				'authenticationMiddleware',
				'Invalid token: No username ' + error,
				403,
				res
			);
		}

		next();
	} catch (error) {
		return throwError('authenticationMiddleware', 'Invalid token ' + error, 403, res);
	}
}
