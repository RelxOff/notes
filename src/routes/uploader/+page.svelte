<script lang="ts">
  import { onMount } from 'svelte';
  import { Filemanager, WillowDark } from "@svar-ui/svelte-filemanager";
  import { env } from '$env/dynamic/public';

  // interfaces
  interface MappedFile {
    id: string;
    parent: string | number;
    name: string;
    type: "folder" | "file";
    size: number;
    date: Date;
    ext: string;
  }
  // reactive variable (if status changed the website is updated with the data)
  let files = $state<MappedFile[]>([]);
  let drive = $state({
    used: 0,
    total: 0
  });

  // adds 2 items (UUID and Path) to the info of an item
  function getExtraInfo(file: any) {
    return {

      "UUID": file.uuid || "N/A",
      "Path": file.id
    };
  };
  

  async function loadFiles() {
    try {
      const response = await fetch("http://localhost:3000/api/get-all-data", {
        method: "GET",
        headers: { "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}` }
      });
      
      const result = await response.json();
      if (response.ok) {
        const rawData = result.data || result;

        files = rawData.map((item: any) => {
          const isFolder = item.type === 'folder';
          return {
            id: item.id,
            uuid: item.uuid, // need to add function extra info maybe also for url
            parent: item.parent || 0,
            date: new Date(item.date),
            size: isFolder ? 0 : item.size,
            name: item.value,
            type: isFolder ? "folder" : "file",
            ext: isFolder ? "" : item.type
          } as MappedFile;
        });
      }
    } catch (error) {
      console.error("Error loading: ", error);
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
      console.error("Error loading drive info: ", error);
    }
  }
  
  // todo experiment on what info i can get ------------------------------------------------------------------------------------------------------------------------
  // reacts to the inputs from the website like delete, create etc.
  async function handleInit(api: any) {
    // just for logging
    api.on("set-path", ({ id }: { id: string }) => {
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
    api.on("download-file", (ev: { id: string }) => {
      const item = files.find(f => f.id === ev.id);
      console.log("Attempting to download file:", item?.name || ev.id);
    });

    // copy files
    api.on("copy-files", ({ ids, target }: { ids: string[], target: string }) => {
      console.log(`Files ${ids.join(", ")} were copied to ${target}`);
    });
    
    // createfile (both for manual and upload | also for creatinf folder)
    // need to figure out how newid is saved in frontend how to pass a whole file
    api.intercept("create-file", async ({ parent, file }: { parent: string, file: MappedFile}) => { 
      // create if for file and folder api call
      if (file.type === "file") {
        console.log("file")
        const response = await fetch("http://localhost:3000/api/create-file", {
          method: "POST",
          headers: { 
            "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: file.name,
            parent: parent,
            date: file.date
          })
        });
        const result = await response.json();
        console.log(result);
        if (response.ok) {
          await loadFiles();
          await loadDriveInfo();
          return false;
        }
      } else if (file.type === "folder") {
        console.log("folder")
        const response = await fetch("http://localhost:3000/api/create-folder", {
          method: "POST",
          headers: { 
            "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: file.name,
            parent: parent,
            date: file.date
          })
        });
        const result = await response.json();
        console.log(result);
        if (response.ok) {
          await loadFiles();
          await loadDriveInfo();
          return false;
        }
      } else {
        console.log("else");
      }
    });

    // deleting files (for files and folders)
    api.on("delete-files", ({ ids }: {ids: string[]}) => {
      console.log(`${ids.join(", ")} were deleted`);
    });
    
    // moving a file or folder (cutting and pasting)
    api.on("move-files", ({ ids, target }: {ids: string[], target: string}) =>
    console.log(`${ids.join(", ")} moved to ${target}`));

    // rename file
    api.on("rename-file", ({ id, name }: {id: string, name: string}) => {
      console.log(`${id} was renamed to ${name}`);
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
      data={files} 
      init={handleInit}
      drive={drive} 
      extraInfo={getExtraInfo as any}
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