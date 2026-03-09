<script lang="ts">
  import { onMount } from 'svelte';
  import { Filemanager, WillowDark } from "@svar-ui/svelte-filemanager";
  //import Filemanager from "@svar-ui/svelte-filemanager/src/components/Filemanager.svelte";
  //import WillowDark from "@svar-ui/svelte-filemanager/src/themes/WillowDark.svelte";
  import { env } from '$env/dynamic/public';

  // interfaces 
  interface MappedFile {
    id: string;
    uuid: string;
    parent: string | number;
    date: Date;
    name: string;
    size: number;
    type: "folder" | "file";
    ext: string;
  }
  // reactive variable (if status changed the website is updated with the data)
  let files = $state<MappedFile[]>([]);
  let drive = $state({
    used: 0,
    total: 0
  });

  // adds 3 items (Name, URL and UUID) to the info of an item
  function getExtraInfo(file: any) {
    return {
      "Name": file.name,
      "URL": file.url, // <-- need to fix that -------------------------------
      "UUID": file.uuid || "n/a"
    };
  };

  async function loadFiles() {
    try {
      const response = await fetch("http://localhost:3000/api/get-all-data", {
        method: "GET",
        headers: { "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}` }
      });
      
      const result = await response.json();
      console.log(result)
      if (response.ok) {
        const rawData = result.data || result;

        files = rawData.map((item: any) => { // the extra info here is so the object has it and is not only visible in info
          const isFolder = item.type === 'folder';
          return { 
            id: item.id, // name with path for folder structure
            uuid: item.uuid,
            parent: item.parent || 0,
            date: new Date(item.date),
            name: item.value, // name
            size: item.size,
            type: isFolder ? "folder" : "file",
            ext: isFolder ? "" : item.type, // for icon 
          } as MappedFile; // maybe add more to it
        });
        console.log(files)
      }
    } catch (error) {
      console.error("error loading files: ", error);
    }
  }

  async function loadDriveInfo() {
    try {
      const response = await fetch("http://localhost:3000/api/getStorageMetadata", {
        method: "GET",
        headers: { "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}` }
      });
      if (response.ok) {
        const result = await response.json();
        // get bytes SVAR formats bytes to kb, mb, gb etc
        return drive = {
          used: result.bytes_used,
          total: result.bytes_used + result.bytes_remaining
        };
      }
    } catch (error) {
      console.error("error loading drive info: ", error);
    }
  }

  // add router (change url based on which folder user is in) -------------------------------------------------------------------------------
  // load data based on which folder you are in
  // reacts to the inputs from the website like delete, create etc.
  // when api.intercept and you return false ui doesnt change but if you do await loadFiles() data is reloaded 
  // --> so for creating both is needed so that there is no temp file and the uuid updates in the info
  // return false in intercept --> no creation of temp file
  async function handleInit(api: any) {
    // just for logging
    api.on("set-path", ({ id }: { id: string }) => { // maybe dont load everything at once and for every folder is opend only load the items in the folder -------------
      if (id === "/") { // "/" is root
        console.log("Returned to Root");
      } else {
        const folder = files.find(f => f.id === id);
        console.log("View changed to folder:", folder?.name || id);
      }
    });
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
          const response = await fetch(`http://localhost:3000/api/download/${item.uuid}`, {
            method: "GET",
            headers: { "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}` }
          });
  
          if (response.ok) {
            const result = await response.json();
            const downloadURL = result.signedUrl;
            window.location.assign(downloadURL);
          } else throw new Error("couldnt get download url file")
        } else throw new Error("couldnt get item")
        
      } catch (error) {
        alert(error);
      }
    });

    // copy files
    api.intercept("copy-files", async ({ ids, target }: { ids: string[], target: string }) => {
      try {
        console.log("copy");
        const selectedData = ids
        .map(id => api.getFile(id))
        .filter(file => file !== undefined);
        const targetItem = api.getFile(target);
        //console.log("ids", selectedData);
        //console.log("target", targetItem);

        const response = await fetch("http://localhost:3000/api/copy", {
          method: "PUT",
          headers: { 
            "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            target: targetItem,
            data: selectedData
          })
        });
        if (response.ok) {
          console.log("test copy ok");
          //const result = await response.json();
          //console.log(result)
          await loadFiles();
        } else throw new Error("couldnt copy data")
        //await loadDriveInfo();
        await loadFiles();
        return false;
      } catch (error) {
        alert(error);
        return false; // ? check later
      }
    });
    
    // createfile (both for manual and upload | also for creat inf folder)
    // need to figure out how newid is saved in frontend how to pass a whole file
    // is intercept to have api.getFile() (--> gets file item based on SVAR id) and return false so no temp items are left
    api.intercept("create-file", async ({ parent, file }: { parent: string, file: any}) => { 
      try {
        // upload files
        console.log(file);
        const parentObject = api.getFile(parent);          
        if (file.file) {
          console.log("upload file");
          const formData = new FormData();
          formData.append("parentFolder", parentObject.uuid ?? null);
          formData.append("files", file.file);
          // SVAR does executes this api.intercept for every file is ulpoaded so technically upload file fetch doesnt need to accept arrays
          // This is where you would use FormData to upload to your server
          const response = await fetch("http://localhost:3000/api/upload-multiple-files", {
            method: "POST",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
            },
            body: formData
          });
          if (response.ok) {
            //const result = await response.json();
            await loadFiles();
            return false;
          } else throw new Error("couldnt create file")
        }
        // does file need to be array because upload is also handled here -----------------------------------------------------------------------------------
        else if (file.type === "file") {
          console.log("create file")
          const response = await fetch("http://localhost:3000/api/create-file", {
            method: "POST",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              name: file.name,
              parent: parentObject.uuid ?? null,
              date: file.date
            })
          });    
          if (response.ok) {
            //const result = await response.json();
            await loadFiles();
            return false;
          } else throw new Error("couldnt create file")
        } else if (file.type === "folder") {
          console.log("create folder")
          const response = await fetch("http://localhost:3000/api/create-folder", {
            method: "POST",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              name: file.name,
              parent: parentObject.uuid ?? null,
              date: file.date
            })
          });
          //const result = await response.json();
          //console.log(result)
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
        console.log(ids)
        
        // get based in the file path (for SVAR its the id) the uuid with getFile and map them into one array
        let fileUUID: string[] = [];
        let folderUUID: string[] = [];
        ids.map(id => {
            const item = api.getFile(id);
            console.log(item.type)
            if (item.type === "file") fileUUID.push(item ? item.uuid : null);
            else if (item.type === "folder") folderUUID.push(item ? item.uuid : null);
          });
        
        const response = await fetch("http://localhost:3000/api/delete-any", {
          method: "DELETE",
          headers: { 
            "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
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
          //await loadDriveInfo();
          //return false;
        } else throw new Error("couldnt create file")
        
        //console.log(await loadFiles());
        //return false;
        console.log("test");
        return false;
      } catch (error) {
        alert(error);
        return false;
      }
    });
    


    // moving a file or folder (cutting and pasting)
    api.intercept("move-files", async ({ ids, target }: {ids: string[], target: string}) => {
      try {
        console.log("move");
        const selectedData = ids
          .map(id => api.getFile(id))
          .filter(file => file !== undefined);
        const targetItem = api.getFile(target);
        console.log(selectedData)
        console.log(targetItem.uuid)
        const response = await fetch("http://localhost:3000/api/move-data", {
            method: "POST",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              data: selectedData,
              target: targetItem.uuid
            })
          });
          if(response.ok){
            //const result = await response.json();
            await loadFiles();
            return false;
          } else throw new Error("couldnt move file")
      } catch (error) {
        alert(error);
      }
    });

    // rename file
    // intercept because otherwise i cant use the api.getFiles and to reload page so no temp items are left
    api.intercept("rename-file", async ({ id, name }: {id: string, name: string}) => {
      try {
        console.log("rename");
        console.log(id);
        console.log(name);
        
        // id --> folder/file.ext | name --> file.ext
        const item = api.getFile(id);
        const parent = api.getFile(item.parent);
        if (item.type === "file"){
          const response = await fetch("http://localhost:3000/api/rename-file", {
            method: "PUT",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              id: item.uuid,
              newNameWithExt: name,
              parentFolderId: parent.uuid
            })
          });
          if (response.ok) {
            //const result = await response.json();
          } else throw new Error("couldnt rename folder")
        } else if (item.type === "folder") {
          const response = await fetch("http://localhost:3000/api/rename-folder", {
            method: "PUT",
            headers: { 
              "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              id: item.uuid,
              newName: name,
              parentFolderId: parent.uuid
            })
          });
          
          if (response.ok) {
            //const result = await response.json();
            await loadFiles();
          } else throw new Error("couldnt rename folder")
          await loadFiles();
          return false;
        } else throw new Error("couldnt rename item")
        
      console.log("rename");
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
</script>

<div class="filemanager-container" style="height: 600px; width: 100%;">
  <WillowDark>
    <Filemanager 
      extraInfo={getExtraInfo as any}
      data={files} 
      init={handleInit}
      drive={drive} 
    />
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
    /*padding-bottom: 3.1rem;  Platz für den Footer schaffen/ component nach oben drücken, so dass der footer nicht über diesem component liegt */
    /*margin-bottom: 0.5rem;  um etwas Abstand zu schaffen zwischen diesem comoponent und dem footer*/
    height: calc(100vh - var(--header-height) - var(--footer-height) - var(--toolbar-height)) !important;  /* die rest höhe diesem component geben */

    :global(.wx-upload-area) {
      overflow-y: hidden !important;
    }
}
</style>