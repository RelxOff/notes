<script lang="ts">
  import { onMount } from 'svelte';
  import { WillowDark } from "@svar-ui/svelte-filemanager";
  import { apiFetch } from '$lib';
	import FilemanagerWithRouting from "$lib/components/FilemanagerWithRouting.svelte";
  import { browser } from "$app/environment";
  /* for path changes
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { get } from 'svelte/store';
	import { identifierToKeywordKind } from 'typescript';
  */

  // interfaces
  interface SVARData {
    id: string;
    uuid: string | null;
    parent: string | number;
    name: string;
    type: "folder" | "file";
    size: number;
    date: Date;
    ext: string;
    url: string | null;
  }
  interface ResponseData {
    id: string;
    uuid: string;
    value: string;
    type: "folder" | "file";
    parent: string | number;
    size: number;
    date: Date;
    url: string | null;
  }
  interface ExtraSVARData {
    id: string;
    uuid: string;
    parent: string | number;
    name: string;
    type: "folder" | "file";
    size: number;
    date: Date;
    ext: string;
    url?: string | null;
    data: SVARData[] | null;
  }
  // create and upload
  interface CreateData {
    date: Date;
    name: string;
    size?: number;
    type: "folder" | "file"; //for testing put string
    file?: File; // https://developer.mozilla.org/en-US/docs/Web/API/File
  }
  interface FilemanagerAPI {
    // <T> so input is costum as well as response 
    on: <T>(event: string, callback: (data: T) => void) => void;
    // need to return boolean
    intercept: <T>(event: string, callback: (data: T) => boolean | Promise<boolean>) => void;
    // input is a id (uuid) is never null cause you need input to execute the action and if null the action isnt executed
    getFile: (id: string) => SVARData; 
    //exec: (command: string, options: Record<string, unknown>) => void; // not used right now but in FilemanagerWithRouting but there it has its own interface
  }




  // reactive variable (if status changed the website is updated with the data)
  let files = $state<SVARData[]>([]);
  let drive = $state({
    used: 0,
    total: 0
  });

  // adds 3 items (Name, URL and UUID) to the info of an item
  function getExtraInfo(file: ExtraSVARData) {
    if (file.url) {
      return {
        "Name": file.name,
        "URL": file.url, // <-- need to fix that -------------------------
        "UUID": file.uuid
      };
    } else {
      return {
        "Name": file.name,
        "UUID": file.uuid
      };
    }
  };

  // problem if i load all data and the storage is big then it will load for a long time
  // if the path of the current location would also be in the url then it would improve load time and i can use links to go directly into a desired folder
  // but idk if svar supports that their demo doesnt and how would i generate the file tree in the left panel
  async function loadFiles() {
    try {
      /* gets all data in a specific folder 
      const pathFromUrl = get(page).params.path || "";
      console.log(pathFromUrl)
      const response = await apiFetch(`/api/get-all-data-in-folder/${pathFromUrl}`, {
        method: "GET",
        credentials: "include"
      });

      const result = await response.json();
      console.log(result);
      if (response.ok) {
        const rawData = result.data || result;

        files = rawData.map((item: any) => {
          const isFolder = item.type === 'folder';
          return {
            id: item.id, //name with path for folder structure
            uuid: item.uuid,
            parent: item.parent || 0,
            date: new Date(item.date),
            size: item.size,
            name: item.value, // name
            type: isFolder ? "folder" : "file",
            ext: isFolder ? "" : item.type // for icon
          } as MappedFile;
        });
      }*/
      // --------------------------------------------------------------
      const response = await apiFetch("/api/get-all-data", {
        method: "GET",
        credentials: "include"
      });
      const result = await response.json();
      console.log(result);
      if (response.ok) {
        const rawData = result.data || result;
        files = rawData.map((item: ResponseData) => {
          const isFolder = item.type === 'folder';
          return {
            id: item.id, //name with path for folder structure
            uuid: item.uuid,
            parent: item.parent || 0,
            date: new Date(item.date),
            size: item.size,
            name: item.value, // name
            type: isFolder ? "folder" : "file",
            ext: isFolder ? "" : item.type, // for icon
            url: item.url
          } as SVARData;
        });
      } else throw new Error(result) // idk if result correct? ----------------------------------------------------
    } catch (error) {
      console.error("Error loading: ", error);
    }
  }

  async function loadDriveInfo() {
    try {
      const response = await apiFetch("/api/getStorageMetadata", {
        method: "GET",
        credentials: "include"
      });
      const result = await response.json();
      console.log(result);
      if (response.ok) {
        // get bytes SVAR formats bytes to kb, mb, gb etc
        return drive = {
          used: result.bytes_used,
          total: result.bytes_used + result.bytes_remaining
        };
      } else throw new Error(result) // idk if result correct? ----------------------------------------------------
    } catch (error) {
      console.error("Error loading drive info: ", error);
    }
  }

  function isReservedName(name: string): boolean {
    // list of reserved names (they could be troubeling if used)
    const forbidden = [
      "admin", "root", "system", "config", "bin", 
      "body", "undefined", "null", "none"
    ];
    // return boolean
    return forbidden.includes(name.toLowerCase().trim());
  }

  function isValidItemName(name: string): boolean {
    // 1check for empty or whitespaces
    if (!name || name.trim().length === 0) {
      console.error("validation failed: name is empty");
      return false;
    }
    // check length
    if (name.length > 255) {
      console.error("validation failed: name exceeds 255 characters");
      return false;
    }
    // check for illegal characters because they could destroy/ irretate system
    const illegalChars = /[\\/:*?"<>|@]/;
    if (illegalChars.test(name)) {
      console.error("validation vailed: contains illegal characters");
      return false;
    }
    // check for reserved names
    if (isReservedName(name)) return false;

    return true;
  }
  
  // load data based on which folder you are in
  // reacts to the inputs from the website like delete, create etc.
  // when api.intercept and you return false ui doesnt change but if you do await loadFiles() data is reloaded 
  // --> so for creating both is needed so that there is no temp file and the uuid updates in the info
  // return false in intercept --> no creation of temp file
  async function handleInit(api: FilemanagerAPI) {
    //console.log(api)
    // idk for now but could be used for download when file double clicked
    // todo decide wether to open or download the file -------------------------------------------------------------------------------------------------------------
    api.on("open-file", ({ id }: { id: string }) => {
      const item = files.find(f => f.id === id);
      if (item && item.type === "file") {
        console.log("File opened/downloaded:", item.name);
      }
    });
    
    // download files
    api.on("download-file", async (ev: { id: string }) => { // idk why named ev but this gets the id of the object like folders/name.ext
      try {
        console.log("download");
        const item = files.find(f => f.id === ev.id); // this searches in the $state files rune for the correct item and gives it as a whole back
        if (item) {
          const response = await apiFetch(`http://localhost:3000/api/download/${item.uuid}`, {
            method: "GET",
            credentials: "include"
          });
          const result = await response.json();
          console.log(result);
          if (response.ok) {
            const downloadURL = result.signedUrl;
            window.location.assign(downloadURL);
          } else throw new Error("couldnt get download url file")
        } else throw new Error("couldnt get item")
        
      } catch (error) {
        alert(error);
      }
    });

    // copy files
    api.intercept("copy-files", async ({ ids, target }: { ids: string[], target: string }) => { // needs a own path cause every copy shouldd have copy x at the end --------------
      try {
        console.log("copy");
        const selectedData = ids
          .map(id => api.getFile(id))
          .filter(file => file !== undefined);
          const targetItem = api.getFile(target);
        //console.log("ids", selectedData);
        //console.log("target", targetItem);

        const response = await apiFetch("http://localhost:3000/api/copy", { // nothing happens when copying folder but file is fine but response is ok?
          method: "PUT",
          credentials: "include",
          headers: { 
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            target: targetItem,
            data: selectedData
          })
        });
        const result = await response.json();
        console.log(result)
        if (response.ok) {
          await loadFiles();
          await loadDriveInfo();
          return false;
        } else throw new Error("couldnt copy data")
      } catch (error) {
        alert(error);
        return false; // ? check later
      }
    });
    
    // createfile (both for manual and upload | also for creat inf folder)
    // if upload then add (copy x) on name already existing and on manual creating not 
    // is intercept to have api.getFile() (--> gets file item based on SVAR id) and return false so no temp items are left
    api.intercept("create-file", async ({ parent, file }: { parent: string, file: CreateData}) => { 
      try {
        // upload files
        console.log("create/ upload");
        console.log(file);
        const isNameValid = isValidItemName(file.name);
        if (!isNameValid){
          console.log("name not valid", file.name)
          throw new Error("illegal name")
        }
        const parentObject = api.getFile(parent);          
        if (file.file) {
          const formData = new FormData();
          formData.append("parentFolder", parentObject.uuid ?? ""); // "" is null in backend i chekc if "" then null
          formData.append("files", file.file);
          // SVAR does executes this api.intercept for every file is ulpoaded so technically upload file fetch doesnt need to accept arrays
          // This is where you would use FormData to upload to your server
          const response = await apiFetch("http://localhost:3000/api/upload-multiple-files", {
            method: "POST",
            credentials: "include",
            body: formData
          });
          const result = await response.json();
          console.log(result);
          if (response.ok) {
            await loadFiles();
            return false;
          } else throw new Error("couldnt create file")
        }
        // does file need to be array because upload is also handled here -----------------------------------------------------------------------------------
        // create if for file and folder api call
        else if (file.type === "file") {
          console.log("file")
          const response = await apiFetch("http://localhost:3000/api/create-file", {
            method: "POST",
            credentials: "include",
            headers: { 
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              name: file.name,
              parent: parentObject.uuid ?? null,
              date: file.date
            })
          });    
          const result = await response.json();
          console.log(result);
          if (response.ok) {
            await loadFiles();
            return false;
          } else throw new Error("couldnt create file")
        } else if (file.type === "folder") {
          console.log("create folder")
          const response = await apiFetch("http://localhost:3000/api/create-folder", {
            method: "POST",
            credentials: "include",
            headers: { 
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              name: file.name,
              parent: parentObject.uuid ?? null,
              date: file.date
            })
          });
          const result = await response.json();
          console.log(result)
          if (response.ok) {
            await loadFiles();
            return false;
          } else throw new Error("couldnt create folder")
        } else {
          throw new Error("something very wrong")
        }
        
      } catch (error) {
        alert(error);
        return false;
      }
    });

    // deleting files (for files and folders)
    // intercept because otherwise i cant use the api.getFiles (because the to be deleted items are marekd as deleted and so therefore not available) 
    // and to return false so no temp items are left
    api.intercept("delete-files", async ({ ids }: {ids: string[]}) => {
      try {
        console.log("delete");
        // get based in the file path (for SVAR its the id) the uuid with getFile and map them into one array
        let fileUUID: (string | null)[] = [];
        let folderUUID: (string | null)[] = [];
        
        ids.map(id => {
            const item = api.getFile(id);
            if (item.type === "file") fileUUID.push(item ? item.uuid : null);
            else if (item.type === "folder") folderUUID.push(item ? item.uuid : null);
          });

        const response = await apiFetch("http://localhost:3000/api/delete-any", {
          method: "DELETE",
          credentials: "include",
          headers: { 
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            fileIds: fileUUID,
            folderIds: folderUUID
          })
        });
        const result = await response.json();
        console.log(result);
        if (response.ok) {
          await loadDriveInfo();
          return true;
        } else throw new Error("couldnt create file")
      } catch (error) {
        alert(error);
        return false;
      }
    });
    


    // moving a file or folder (cutting and pasting)
    api.intercept("move-files", async ({ ids, target }: {ids: string[], target: string}) =>{
      try {
        console.log("move");
        const selectedData = ids
          .map(id => api.getFile(id))
          .filter(file => file !== undefined);
        const targetItem = api.getFile(target);
        const response = await apiFetch("http://localhost:3000/api/move-data", {
          method: "POST",
          credentials: "include",
          headers: { 
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            data: selectedData,
            target: targetItem?.uuid ?? null
          })
        });
        const result = await response.json();
        console.log(result);
        if(response.ok){
          await loadFiles();
          return false;
        } else throw new Error("couldnt move file")
      } catch (error) {
        alert(error);
        return false; // idk if false is correct
      }
    });

    // rename file
    // intercept because otherwise i cant use the api.getFiles and to reload page so no temp items are left
    api.intercept("rename-file", async ({ id, name }: {id: string, name: string}) => {
      try {
        console.log("rename");
        // id --> folder/file.ext | name --> file.ext
        const item = api.getFile(id);
        const isNameValid = isValidItemName(name);
        if (!isNameValid){
          console.log("name not valid", name)
          throw new Error("illegal name")
        }
        const parent = api.getFile(String(item.parent)); // in SVARData is "string | number" because sometimes svar says parent is 0
        if (item.type === "file"){
          const response = await apiFetch("http://localhost:3000/api/rename-file", {
            method: "PUT",
            credentials: "include",
            headers: { 
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              id: item.uuid,
              newNameWithExt: name,
              parentFolderId: parent.uuid
            })
          });
          const result = await response.json();
          console.log(result)
          if (response.ok) {
            return true;
          } else throw new Error("couldnt rename file")
        } else if (item.type === "folder") {
          const response = await apiFetch("http://localhost:3000/api/rename-folder", {
            method: "PUT",
            credentials: "include",
            headers: { 
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              id: item.uuid,
              newName: name,
              parentFolderId: parent.uuid
            })
          });
          const result = await response.json();
          console.log(result);
          if (response.ok) {
            return true;
          } else throw new Error("couldnt rename folder")
        } else throw new Error("couldnt rename item")
        
      } catch (error) {
        alert(error);
        return false
      }

    });
  }

  // onMount waits till basics are loaded(html frame) and then executes the functions
  onMount(() => {
    loadFiles();
    loadDriveInfo();
  });
  const baseUrl = "/uploader";
	const defaultInitialPath = "/";
</script>

<div class="filemanager-container" style="height: 600px; width: 100%;">
  <WillowDark>
    {#if browser && files && files.length > 0}
      <FilemanagerWithRouting 
        extraInfo={getExtraInfo}
        data={files} 
        init={handleInit}
        drive={drive} 
        routing={true}
        {baseUrl}
        initialPath={defaultInitialPath}
      />
    {:else}
      <p>Waiting for file data...</p>
    {/if}
  </WillowDark>
</div>

<style>
  :global(html, body) {
    margin: 0;
    padding: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .filemanager-container {
    width: 100%;
    height: 100%;
  }
  :global(.wx-willow-dark) {
    display: flex !important;
    flex-direction: column;
    flex: 1;
  }
  :global(.wx-filemanager) {
    height: auto !important; 
    min-height: 100% !important; 
    border: none !important;
  }
  :global(.wx-filemanager-body),
  :global(.wx-scroll-view),
  :global(.wx-filemanager-list) {
    height: auto !important;
    overflow: auto !important;
  }
  :global(.wx-filemanager-grid-content) {
    height: auto !important;
    overflow: auto !important;  
  }
  :global(.content) {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden; 
  }
  :global(.filemanager-container) {
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100%;
  }
  :global(.wx-filemanager) {
    height: 100% !important;
    min-height: 100% !important;
  }
  :global(.wx-filemanager-body) {
    flex: 1;
  }
  :global(.wx-cards) {
    flex: 1;
    overflow-y: auto !important;
    padding: 0.025rem !important;
    margin-top: 0.625rem !important;
    height: calc(100% - 0.625rem) !important;
  }
  :global(.wx-upload-area){
    border: 0 !important;
  }
  :root {
    --header-height: 3.9rem; 
    --footer-height: 3.9rem;
    --toolbar-height: 3.5rem;
    }
  :global(.wx-content-wrapper) {
    height: calc(100vh - var(--header-height) - var(--footer-height) - var(--toolbar-height)) !important;

    :global(.wx-upload-area) {
      overflow-y: hidden !important;
    }
  }
  /* info panel a bit big maybe shrink it in future but it doenst stick to right
  if you try to shrink other things will shrink too because same class name
  and diffrent class name for selected and unselected
  :global(.wx-wrapper){
  }
  :global(.wx-info){
  }
  */
</style>