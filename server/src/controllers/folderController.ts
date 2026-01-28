import { type Request, type Response } from 'express';
import { getSupabase } from '../index';

export const getFolders = async (req: Request, res: Response) => {
	const supabase = getSupabase();
	const { data: folder, error } = await supabase.from('folder').select('*');

	if (error) {
		return res.status(500).json({ error: error.message });
	}

	res.json(folder);
};
