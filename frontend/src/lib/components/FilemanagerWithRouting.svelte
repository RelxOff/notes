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

  // interfaces
  interface SetPathConfig {
    id: string;
    panel: number;
    selected: string[];
  }
  interface FilemanagerAPI {
    exec: (command: string, options: { id: string } | Record<string, unknown>) => void;
    intercept: (command: string, callback: (config: SetPathConfig) => boolean | SetPathConfig) => void;
    getFile: (id: string) => Record<string, unknown> | null; 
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

      // this is only so you cant click on the path bar but still can click on the body folder to get there
      // before if you clicked on the path bar you would end up in the body folder which wasnt meant to be (and if it didnt exist only the url would change)
      // ---------------------------------------------
      // creating a mutation of Interface MouseEvent
      // its like extend but not really
      // SvelteEvent is a MouseEvent but also has 2 extra properties
      type SvelteEvent = MouseEvent & {
        // __root: internal Svelte property used for tracking 
        // the event only has the property __root when the path bar is clicked and if the folder is clicked in the left panel it doesnt have it
        // so this why ? and unknown because i only care about the existance of root and the value doesnt matter
        __root?: unknown;
        // detail: it exists on MouseEvent as a number (click count)
        // by intersecting wiht unknown the strict number rule of detail is bypassed
        // so i can check for library-specific object without a type error
        detail?: unknown; 
      };
      // watches clicks/ when path changes
      // ! because i know its not null
      filemanagerApi!.intercept("set-path", (config: SetPathConfig) => {
        // define the browser event as a var
        const win = (window as unknown) as Record<string, unknown>; // this is so the event in win.event isnt deprecated
        const ev = win.event as SvelteEvent | undefined;

        // look for the svelte signature if __root exist
        // !! ensures the result is a boolean because __root could be anything undefined, null, HTMLElement etc. (so ! --> not and !! --> back to normal)
        const hasSvelteMetadata = !!(ev && ev.__root);

        // look for the event signature detail 
        // if detail is a object then its a library-specific event (like a file rename) rather than a simple click
        const isCustomEvent = !!(ev && typeof ev.detail === 'object' && ev.detail !== null);

        // 4. THE FILTER: If we are trying to navigate to a folder named "body",
        // BUT there is no Svelte or Custom metadata, it means the user clicked 
        // the actual <body> tag in app.html. We block it to prevent a broken URL.
        /* for testing what is clicked so the right action can be taken
        console.log(config)
        console.log(hasSvelteMetadata)
        console.log(isCustomEvent)
        console.log("____________________________________")
        console.log(isNavigating)
        console.log(routing) 
        console.log(routingInitialized)
        */
        if (config.id === "body" && !hasSvelteMetadata && !isCustomEvent && isNavigating && routing && !routingInitialized){
          // its reload because no svelte metadata, website is currently navigating and routing isnt initialized yet
          console.log("reload with path /uploader/body");
          updateUrlFromPath(config.id);
        } else if (config.id === "body" && hasSvelteMetadata && !isCustomEvent && !isNavigating && routing && routingInitialized){
          // its a click on the folder body (which is in root) because id = body, has svelte metadata (because a real click), 
          // currently no routing done, routing is ready and it was initialized (which means the loading of the page was already done)
          console.log("left panel click on body folder");
          updateUrlFromPath(config.id);
        } else if (config.id === "body" && !hasSvelteMetadata && !isCustomEvent && !isNavigating && routing && routingInitialized){
          // its a click on the path bar (not on a name of a folder) because no svelte metadata, currently no routing done, 
          // routing is ready and it was initialized (which means the loading of the page was already done)
          console.log("path bar click");
          // return false so nothing happens
          return false;
        } else {
          // any other click to another folder
          console.log("click or reload for any other folder");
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