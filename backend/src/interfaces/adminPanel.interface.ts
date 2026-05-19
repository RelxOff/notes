export interface MappedUser {
  id: string;
  username: string;
  email: string | undefined;
  created_at: string;
  role: string;
}
//! put interface in interface file
//! differentiate between supabase client , anon and admin client pls
