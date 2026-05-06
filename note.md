It is a one man website. The login, register and adminpanel parts of the website is only for me so I know how to create this (essentially training/ experience).
therefore here is the rls if i would update the page to multi user.
note:
every data set has a owner_id/ user_id column so i know who created it and for the bucket it is managed so every user gets its own folder in root and then has subfolders like md and fm to store the different files.

## 👤 1. Table: users

Only the owner can see/edit their profile; Admins can manage everyone.

```
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Allow user to manage their own row
CREATE POLICY "user_self_manage" ON users
FOR ALL USING (auth.uid() = id);

-- Allow admin to manage all rows
CREATE POLICY "admin_all_manage" ON users
FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
```

## 🔑 2. Table: refresh_tokens

Strictly private. Only the user's ID can access their own token.

```
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "token_owner_only" ON refresh_tokens
FOR ALL USING (auth.uid() = user_id);
```

## 📝 3. Tables: md_files, md_folder, file, folder

These follow your "Editor" (md) and "Filemanager" (fm) logic.

```
-- Run this for each: md_files, md_folder, file, folder
ALTER TABLE md_files ENABLE ROW LEVEL SECURITY;

-- The policy checks the JWT role first, then checks ownership
CREATE POLICY "manage_content" ON md_files
FOR ALL USING (
  auth.jwt() ->> 'role' = 'admin' OR
  auth.uid() = user_id
);
```

## 🔗 4. Table: shared_links

Publicly viewable, but only modifiable by the creator or admin.

```
ALTER TABLE shared_links ENABLE ROW LEVEL SECURITY;

-- SELECT is public (true)
CREATE POLICY "public_view_links" ON shared_links
FOR SELECT USING (true);

-- Management is owner/admin only
CREATE POLICY "manage_links" ON shared_links
FOR ALL USING (
  auth.jwt() ->> 'role' = 'admin' OR
  auth.uid() = user_id
);
```

## 📦 5. Storage Bucket Policies

Assuming your bucket name is user_storage. Users get /md and /fm subfolders.

- Path structure: {userId}/md/file.md or {userId}/fm/photo.jpg

```
-- Enable RLS for storage objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 1. ADMIn: Full access to everything in the bucket
CREATE POLICY "admin_storage_full" ON storage.objects
FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- 2. USER: Manage files inside their own {userId} folder
-- storage.foldername(name) extracts the first part of the path
CREATE POLICY "user_folder_manage" ON storage.objects
FOR ALL USING (
  bucket_id = 'user_storage' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. USER: Restrict uploads to specific subfolders (md/fm)
CREATE POLICY "user_upload_restriction" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'user_storage' AND
  (storage.foldername(name))[1] = auth.uid()::text AND
  (storage.foldername(name))[2] IN ('md', 'fm')
);
```

## Check role first RLS

By checking the role first, the DB saves time. If the role is admin, it doesn't even look at the user_id column.

```
-- This is the fastest logic:
-- Is he an admin? Yes -> Grant access.
-- No? -> Is he the owner? Yes -> Grant access.
CREATE POLICY "fast_access" ON md_files
FOR ALL USING (
  (auth.jwt() ->> 'role') = 'admin' OR
  auth.uid() = user_id
);
```

## little helper to always get the right path

```
// lib/paths.ts
export const getStoragePath = (userId: string, type: 'md' | 'fm', filename: string) => {
    return `${userId}/${type}/${filename}`;
};

// In your component
const path = getStoragePath(user.id, 'md', 'my-notes.md');
// Result: "123-abc/md/my-notes.md"
```

# note

because i know dont bypass rls with the secrete key from my backend i need to also pass the secrete jwt key to supabase so it also can decode it and see the user id and role
so this is how the backend would need to create a client to talk to supabase
supabse knows its me because of ip whitelisting and the we both decode the jwt and if the outcome is something readable then its ok and even then it checks for the role and the users id before it lets anything happen

```
export const getUserSupabase = (req: AuthenticatedRequest) => {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!, // Use ANON key to force RLS
    {
      global: {
        headers: {
          // Supabase uses this to identify the user
          Authorization: `Bearer ${req.cookies.token}`
        }
      }
    }
  );
};
```

if i enable rls supabase must have the same secret jwt key as the backend to also verify the request
technically then i dont need a backend because i could do the requests from the frontend but the user could bypass checks like checking for illegal names like admin
i would have to create the supabase client with the anon key in the backend and then i alos have the rls which checks which user based on their id or whatever policy i created and allows or denies the request so i dont soully rely on the backend for checking this
if rls enabled then:
every table needs to have a column to tell who this data belongs to --> user id
the storage/ bucket then needs to have for every user a folder with its id and then in this folder there needs to be subfolders in which the data then is storred
so id/editor/file.md or id/filemanager/video.mp4
this sorts which data belongs to who and you can also create rls policies so only the user with the id of the folder can access it

```
const token = req.cookies.token;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  },
});
```

## automated storage clean up

```
-- 1. Create a function that handles the deletion
CREATE OR REPLACE FUNCTION delete_storage_object()
RETURNS TRIGGER AS $$
BEGIN
  -- 'storage.objects' is the internal table for files
  DELETE FROM storage.objects
  WHERE name = OLD.storage_path; -- Ensure your table has 'storage_path'
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- 2. Attach the trigger to your content tables
CREATE TRIGGER cleanup_md_files
AFTER DELETE ON md_files
FOR EACH ROW EXECUTE FUNCTION delete_storage_object();

CREATE TRIGGER cleanup_file_manager
AFTER DELETE ON file
FOR EACH ROW EXECUTE FUNCTION delete_storage_object();
```

### rls better every table has column user id

shared_links:
access everyone if column allowed_user_ids is null if not check if the user id is in the array

```
-- Adding user_id to identify owners
ALTER TABLE folder ADD COLUMN user_id uuid REFERENCES users(id);
ALTER TABLE file ADD COLUMN user_id uuid REFERENCES users(id);
ALTER TABLE md_folders ADD COLUMN user_id uuid REFERENCES users(id);
ALTER TABLE md_files ADD COLUMN user_id uuid REFERENCES users(id);
ALTER TABLE shared_links ADD COLUMN user_id uuid REFERENCES users(id);

-- Note: 'refresh_tokens' already has user_id.
-- 'users' uses 'id' as the user identifier.

-------------------------

-- Enable RLS on all 7 tables
ALTER TABLE folder ENABLE ROW LEVEL SECURITY;
ALTER TABLE file ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE md_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE md_folders ENABLE ROW LEVEL SECURITY;

-- 1. Example Policy for 'file' (Repeat this pattern for folder, md_files, md_folders)
CREATE POLICY "Admin full access or user own access" ON file
FOR ALL TO authenticated
USING (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = user_id
)
WITH CHECK (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = user_id
);

-- 2. Policy for 'users' table (uses 'id' instead of 'user_id')
CREATE POLICY "Admin full access or user own profile" ON users
FOR ALL TO authenticated
USING (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = id
);

-- 3. Policy for 'refresh_tokens'
CREATE POLICY "Users manage own tokens" ON refresh_tokens
FOR ALL TO authenticated
USING ((select auth.uid()) = user_id);

-- 4. Policy for 'shared_links'
-- Allow anyone to view via SELECT, but only owners/admins can change/delete
CREATE POLICY "Owners manage links" ON shared_links
FOR ALL TO authenticated
USING (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = user_id
);

-------------------------

-- Allow users to Read/Upload/Delete only in their own folder
CREATE POLICY "User storage access" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'my-bucket' AND (
    (auth.jwt() ->> 'role') = 'admin'
    OR (storage.foldername(name))[1] = (select auth.uid())::text
  )
)
WITH CHECK (
  bucket_id = 'my-bucket' AND (
    (auth.jwt() ->> 'role') = 'admin'
    OR (storage.foldername(name))[1] = (select auth.uid())::text
  )
);

-------------------------

ALTER TABLE shared_links
ADD COLUMN allowed_user_ids uuid[] DEFAULT NULL;



ALTER TABLE shared_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shared links access control" ON shared_links
FOR SELECT
TO anon, authenticated
USING (
  -- 1. Admins see everything
  (auth.jwt() ->> 'role') = 'admin'

  -- 2. Owner always has access
  OR (select auth.uid()) = user_id

  -- 3. Public access (if array is null)
  OR allowed_user_ids IS NULL

  -- 4. Specific user access (check if current user ID is in the array)
  OR (select auth.uid()) = ANY(allowed_user_ids)
);

-- Management Policy (Only Owners and Admins can Create/Update/Delete)
CREATE POLICY "Shared links management" ON shared_links
FOR ALL
TO authenticated
USING (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = user_id
)
WITH CHECK (
  (auth.jwt() ->> 'role') = 'admin'
  OR (select auth.uid()) = user_id
);
```

## jwt verifaction with supabase

my backend acts as a proxy so the frontend/ the user wont know what the backend is (url)
because now i use the supabase auth feature it signs the jwt with a private key which only supabase knows (devs dont know it too) and gives a link to a json so others can verify the legitimacy of the jwt with the jwk set
(asymetric)
https://dteryobuwyrvkzfsbtvr.supabase.co/auth/v1/.well-known/jwks.json

with ai
