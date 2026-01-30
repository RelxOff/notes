import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { IJWTData } from '../interfaces/interface';
import * as dotenv from 'dotenv';
import { throwError } from './errorHandler.js';
import { error } from 'console';
import { getSupabase } from '..';

dotenv.config();

export default async function authorizeMe(req: Request, res: Response, next: NextFunction) {
	try {
		const authHeader = req.headers.authorization;
		if (!authHeader || authHeader === null || authHeader === '' || authHeader === 'null') {
			throwError('authenticationMiddleware', 'No token provided \n' + error, 401);
			return res.status(401).json({ message: 'Unauthorized' });
		}

		const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
		//console.log('Authorization Header:', authHeader);
		//console.log('Extracted Token:', token);

		if (!token) {
			throwError('authenticationMiddleware', 'No token provided \n' + error, 401);
			return res.status(401).json({ message: 'Unauthorized' });
		}

		console.log(process.env.PRIVATE_JWT_SECRET as string);
		const jwtData = jwt.verify(token, process.env.PRIVATE_JWT_SECRET as string);
		console.log('Decoded JWT Data:', jwtData);
		const username = (jwtData as IJWTData).username;

		const supabase = getSupabase();
		const usernameDB: string | undefined = (
			await supabase.from('users').select('user_name').eq('user_name', username).single()
		).data?.user_name;

		if (!usernameDB || usernameDB === null || usernameDB === undefined || usernameDB === 'null') {
			throwError('authenticationMiddleware', 'Invalid token: No username \n' + error, 403);
			return res.status(403).json({ message: 'Forbidden: Invalid user' });
		}

		next();
	} catch (error) {
		throwError('authenticationMiddleware', 'Invalid token \n' + error, 403);
		res.status(403).json({ message: 'Forbidden: Invalid token' });
	}
}
