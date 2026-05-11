# Editor DB queries (MD)

solves race conditions problem so the app doesnt rely only on the item exists function and with this the second query would fail even if both got said ok to create file

```
-- md folder db
ALTER TABLE md_folders
ADD CONSTRAINT unique_folder_name_per_folder
UNIQUE (parent_folder, name);

-- md file db
ALTER TABLE md_files
ADD CONSTRAINT unique_file_name_per_folder
UNIQUE (parent_folder, name);
```
