<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from "$app/environment";
  import { pushState } from "$app/navigation";
  import { Filemanager } from "@svar-ui/svelte-filemanager";
  // help from svar creators and ai 

  let {
    data,
    init,
    drive,
    routing = false,
    baseUrl = "",
    initialPath = "/",
    ...restProps
  } = $props();

  // Define the Intercept configuration for 'set-path'
  interface SetPathConfig {
    id: string;
    [key: string]: unknown;
  }

  // Define the API structure with no 'any'
  interface FilemanagerAPI {
    exec: (command: string, options: { id: string } | Record<string, unknown>) => void;
    intercept: (command: string, callback: (config: SetPathConfig) => boolean | SetPathConfig) => void;
  }

  // fix this any ting
  let filemanagerApi = $state<FilemanagerAPI | null>(null);
  let routingInitialized = $state(false);
  let isNavigating = $state(false);

  // get path from url and decode so svar can understand
  const getPathFromUrl = () => {
    if (!browser) return "";
    // get path from url
    const pathname = window.location.pathname; 
    
    if (pathname.startsWith(baseUrl)) {
      let path = pathname.slice(baseUrl.length);
      
      // special characters are not 1 to 1 in the url they are in codes (example: converts %20 to spaces)
      // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/decodeURIComponent
      path = decodeURIComponent(path); 
      
      // remove / so path is the same as the path (id) in
      if (path.startsWith("/")) path = path.slice(1);
      
      return path; // returns the id (path) so "test/tester100/test 1" instead of "test/tester100/test%201"
    }
    return "";
  };

  // update url to path (path where the user is in)
  const updateUrlFromPath = (path: string) => {
    if (!routing || !routingInitialized || !filemanagerApi || isNavigating) return;

    // add "/" to start of path if not already
    // if path startswith "/" then path else add "/" to start
    const normalizedPath = path.startsWith("/") ? path : "/" + path;

    // if path is "/" then its basepath so ""
    // if path = "/" then "" else normal path
    const cleanPath = normalizedPath === "/" ? "" : normalizedPath;
    
    // base path + folderpath = new path (target)
    let newUrl = baseUrl + cleanPath;
    
    // check if between is really a "/" if not add
    if (cleanPath !== "" && !cleanPath.startsWith("/")) {
      newUrl = baseUrl + "/" + cleanPath;
    }

    // tells app url changed dont execute url change again
    isNavigating = true;
    // change url without reloading whole page
    // fmpath is current path and saved so because it changes now the website knows if back button is clicked where to go
    pushState(newUrl, { fmPath: path });
    // wait 50 ms before listening to any events again
    setTimeout(() => isNavigating = false, 50); 
  };

  // is executed after rough structure is rendered and only once
  onMount(() => {
    // runs when back or forward button is clicked
    const handlePopState = () => {
      // stop if routing is off or the filemanager isnt ready yet
      if (!routing || !filemanagerApi) return;
      
      // get the folder path from the new url the browser just moved to
      const urlPath = getPathFromUrl();
      
      // tell the app we are currently moving so it doesnt try to update the url again
      isNavigating = true;
      
      // force the filemanager to jump to the path found in the url
      filemanagerApi.exec("set-path", { id: urlPath });
      
      // wait 50 ms before listening to any events again
      setTimeout(() => isNavigating = false, 50);
    };

    // start listening for the browsers back/forward navigation events
    window.addEventListener('popstate', handlePopState);
    
    // (cleanup) stop listening to the event if this component is destroyed
    return () => window.removeEventListener('popstate', handlePopState);
  });

  
  // runs once the filemanager is ready and the api is available
  const handleInit = (api: FilemanagerAPI) => {
    // store the api globally in this component so other functions can use it
    filemanagerApi = api;

    // only run routing logic if its enabled and we are in the browser
    if (routing && browser) {
      // get the current folder path from the url (like "testing/subfolder")
      const urlPath = getPathFromUrl();
      
      // decide where to land if urlpath doesnt exist then in root (initialpath is root cause default is "/")
      let targetPath = urlPath || initialPath;

      // match data format to svar format
      // dont remove "/" if its only "/"
      if (targetPath.startsWith("/") && targetPath !== "/") {
        targetPath = targetPath.slice(1);
      }

      // watches clicks/ when path changes
      // ! because i know its not null
      filemanagerApi!.intercept("set-path", (config: SetPathConfig) => {
        // only update url if it isnt changing right now and if routing is ready
        console.log(config)
        if (!isNavigating && routing && routingInitialized) {
          updateUrlFromPath(config.id);
        }
        // proceed with navigation
        return config;
      });

      // forces filemanager to correct folder on page load
      const forceJump = () => {
        // if target is root then dont jump
        if (targetPath && targetPath !== "/") {
          // mysteriously adds space to front or back if logged with string
          console.log("jump to path:\n", targetPath);
          
          // tell the app we are currently moving so it doesnt try to update the url again
          isNavigating = true;
          // tell filemanager to open specific folder
          api.exec("set-path", { id: targetPath });
          // wait 100ms for the jump to finish then turn the listener back on
          setTimeout(() => {
            isNavigating = false;
            routingInitialized = true;
            updateUrlFromPath(targetPath);
          }, 100);
        } else {
          // if we are at root just mark routing as ready
          routingInitialized = true;
        }
      };

      // wait 500ms before jumping to give the Filemanager time to load the file data
      setTimeout(forceJump, 500);
    }

    // if the user passed an external init function then call it now (in uploader page.svelte)
    if (init) init(api);
  };
</script>

{#if browser}
  <Filemanager
    {data}
    {drive}
    init={handleInit}
    {...restProps}
  />
{/if}