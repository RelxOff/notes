API return data like this
data:[
]
error: string
status: number

not all paths are like the schema above but the most are
the response is the part which is in data

# Other/ General

## /editor-api/tree | get Tree

gets the tree structure for the left sidepanel

### Input

none (GET Request)

### response

```
interface MDTree {
	id: string; // uuid
	name: string; // name
	parent_folder: string | null; // uuid | null
	type: 'folder' | 'file'; // string
	path: string; // name/name
	childrenFiles: MDTreeFile[] | null; // id, name, parent folder, type, path
	childrenFolders: MDTree[] | null; // this object again (nested)
}
interface MDTreeFile {
	id: string; // uuid
	name: string; // name
	parent_folder: string | null; // uuid | null
	type: 'file'; // only file because its an interface for file
	path: string; // name/name
}
```

<!--- -------------------------------------------------------------------------------------------------------------------------------------- -->

# Folder

## /editor-api/createFolder | create Folder

### Input

```
{
  name: string // name
  parent_id: string | null // uuid | null
}
```

### Response

```
{
	id: string; // uuid
	name: string; // name
	parent_folder: string | null; // uuid | null
	type: 'folder'; // string
	path: string; // name/name
	childrenFiles: null; // no sub files can be generated at the same time
	childrenFolders: null; // no sub folders can be generated at the same time
}
```

<!--- ---------------------------------------------------------- -->

## /editor-api/renameFolder/:id | rename Folder

### Input

uuid is parse to backend in domain/ url

```
{
  name: string // new name
}
```

### Response

needs to return children files and folders because path has changed

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> idk if i should then call the tree api again because all the paths of the sub items have changed

```
{
	id: string; // uuid
	name: string; // new name
	parent_folder: string | null; // uuid | null
	type: 'folder'; // string
	path: string; // name/name
	childrenFiles: null; // null
	childrenFolders: null; // null
}
```

<!--- ---------------------------------------------------------- -->

## /editor-api/deleteFolder/:id | delete Folder

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> implement confirm delete button
> needs to have recursive deletion because children files and folders should also be deleted

### Input

uuid is parse to backend in domain/ url

### Response

```
{
  deleted id: string // uuid
}
```

<!--- -------------------------------------------------------------------------------------------------------------------------------------- -->

# File

## /editor-api/createFile | create File

### Input

```
{
  name: string // name
  parent_id: string | null // uuid | null
}
```

### Response

```
{
	id: string; // uuid
	name: string; // name
	parent_folder: string | null; // uuid | null
	type: 'file'; // string
	path: string; // name/name
}
```

<!--- ---------------------------------------------------------- -->

## /editor-api/renameFile/:id | rename File

### Input

uuid is parse to backend in domain/ url

```
{
  name: string // new name
}
```

### Response

```
{
	id: string; // uuid
	name: string; // new name
	parent_folder: string | null; // uuid | null
	type: 'file'; // string
	path: string; // name/name
}
```

<!--- ---------------------------------------------------------- -->

## /editor-api/deleteFile | delete File

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> implement confirm delete button

### Input

uuid is parse to backend in domain/ url

### Response

```
{
  deleted id: string // uuid
}
```

<!--- ---------------------------------------------------------- -->

## /editor-api/getContent/:id | fetch File content

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> content-type is text/plain

### Input

uuid is parse to backend in domain/ url

### Response

`Content-Type: text/plain; charset=utf-8`
This is the raw markdown content exactly as stored.

<!--- ---------------------------------------------------------- -->

## /editor-api/saveFile/:id | save File content

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> content-type is text/plain

### Input

uuid is parse to backend in domain/ url
`Content-Type: text/plain; charset=utf-8`
This is the raw markdown content exactly as stored.

### Response

> [!IMPORTANT]
> --------------------------------------------------------- **IMPORTANT** ---------------------------------------------------------
> idk if i should update the frontend with the input or with the returned data so everything is correct (if i even decide to return data)
> `Content-Type: text/plain; charset=utf-8`
> This is the raw markdown content exactly as stored.

<!--- ---------------------------------------------------------- -->
