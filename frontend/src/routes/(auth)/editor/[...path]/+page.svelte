<script lang="ts">
	import SvelteMarkdown from "@humanspeak/svelte-markdown";
	import { apiFetch } from "$lib";
	import { onMount } from "svelte";
	import { page } from "$app/state";
	import { replaceState } from "$app/navigation";
	import { goto } from "$app/navigation";
	import { DateTime } from "luxon";

	// ----------------------------------- types -----------------------------------
	type ItemType = "file" | "folder";
	// ----------------------------------- interfaces -----------------------------------
	interface TreeItem {
		id: string;
		name: string;
		parentFolder: string | null;
		type: ItemType;
		content?: string;
		expanded?: boolean;
		children?: TreeItem[];
		sort_order: number;
	}
	// MD for data format after get tree request but the tree itself is a TreeItem MDTree is only for formatting the response data
	interface MDTree {
		id: string;
		name: string;
		parent_folder: string | null;
		type: "folder" | "file";
		path: string;
		childrenFiles: MDTreeFile[] | null; // id, name, parent folder, type, path
		childrenFolders: MDTree[] | null;
		sort_order: number;
	}
	interface MDTreeFile {
		id: string;
		name: string;
		parent_folder: string | null;
		type: "folder" | "file";
		path: string;
		sort_order: number;
	}
	/* was created with ai it looks how many items exist with the same parent folder and then adds 1 --> this is then the sort order value
		-- 1. Create the Logic Function
		CREATE OR REPLACE FUNCTION set_next_sort_order()
		RETURNS TRIGGER AS $$
		DECLARE
		    max_order INT;
		BEGIN
		    -- TG_TABLE_NAME is a special variable that tells us which table fired the trigger
		    IF (TG_TABLE_NAME = 'md_folders') THEN
		        SELECT COALESCE(MAX(sort_order), -1) INTO max_order
		        FROM md_folders 
		        WHERE (parent_folder = NEW.parent_folder OR (parent_folder IS NULL AND NEW.parent_folder IS NULL));
		    ELSE
		        SELECT COALESCE(MAX(sort_order), -1) INTO max_order
		        FROM md_files 
		        WHERE (parent_folder = NEW.parent_folder OR (parent_folder IS NULL AND NEW.parent_folder IS NULL));
		    END IF;

		    NEW.sort_order := max_order + 1;
		    RETURN NEW;
		END;
		$$ LANGUAGE plpgsql;

		-- 2. Attach to Folders Table
		CREATE TRIGGER tr_folders_auto_sort
		BEFORE INSERT ON md_folders
		FOR EACH ROW
		WHEN (NEW.sort_order IS NULL) -- Only runs if you didn't manually provide a number
		EXECUTE FUNCTION set_next_sort_order();

		-- 3. Attach to Files Table
		CREATE TRIGGER tr_files_auto_sort
		BEFORE INSERT ON md_files
		FOR EACH ROW
		WHEN (NEW.sort_order IS NULL)
		EXECUTE FUNCTION set_next_sort_order();
	*/
	// ----------------------------------- Runes -----------------------------------
	let tree = $state<TreeItem[]>([]);

	/* mock data
	let tree = $state<TreeItem[]>([
		{
			id: '1',
			name: 'Notes',
			type: 'folder',
			expanded: true,
			children: [
				{
					id: '3',
					name: 'Getting Started',
					type: 'file',
					content: '# Welcome\nThis is your content.'
				}
			]
		}
	]);*/

	// watches sort_order if changed it runs the code inside
	const sortedTree = $derived(tree.toSorted(sortItemsByTypeAndOrder));

	let activeFile = $state<TreeItem | null>(null);
	let sidebarOpen = $state(true);
	let viewMode = $state<"editor" | "split" | "preview">("split");
	let isSaving = $state(false);

	let showChoiceMenu = $state(false);
	let showNamingModal = $state(false);
	let modalAction = $state<"file" | "folder" | "rename" | "delete">("file"); // maybe extend with other thing if needed
	let modalInput = $state("");
	let pendingParentId = $state<string | null>(null);

	let showDeleteConfirmModal = $state(false);

	let menuVisible = $state(false);
	let menuPos = $state({ x: 0, y: 0 });
	let contextTarget = $state<TreeItem | null>(null);

	let errorModal = $state(false);
	let errorModalMessage = $state("unknown error");
	let errorModalStatus = $state<number | null>(400); // check if this is good because null

	let isLoadingTree = $state(true);

	let ignoreNextUrlChange = false;

	let showDatePicker = $state(false);
	let selectedDate = $state<string | null>(null);
	let showCopiedNotification = $state(false);

	// -------------------------------------- costum logic --------------------------------------
	// get and load tree (gettree)
	async function loadTreeData() {
		try {
			const response = await apiFetch("/editor-api/tree", {
				method: "GET",
				credentials: "include"
			});
			const result = await response.json();
			console.log(`%cerror: ${result.error}`, "background: #FFFFFF; color: #FF0000; font-weight: bold;");
			if (response.ok && result.data) {
				if (Array.isArray(result.data)) {
					let mappedTree = result.data.map((rootNode: MDTree) => transformToTreeItem(rootNode));
					tree = mappedTree.sort(sortItemsByTypeAndOrder);
				} else {
					// i dont think this is ever run
					tree = [transformToTreeItem(result.data)]; // test this -----------------------------------------
				}
			} else {
				errorModalMessage = result.error;
				errorModalStatus = result.status;
				errorModal = true;
			}
		} catch (error) {
			console.log(error);
			((errorModalMessage = "couldnt load tree"), error);
			errorModalStatus = null;
			errorModal = true;
		}
	}

	// format response from get tree request
	function transformToTreeItem(mdNode: any, parentId: string | null = null): TreeItem {
		// todo remove any ---------------------- any ----------------------
		const node = mdNode || {};
		const item: TreeItem = {
			id: node.id,
			name: node.name || "Untitled",
			type: node.type || "folder",
			sort_order: node.sort_order,
			expanded: true, // decide if it needs to be change later ------------------------------------------------------------------
			parentFolder: parentId,
			children: []
		};
		const rawFolders = node.childrenFolders || node.folders || [];
		const folderChildren = rawFolders.map(
			(f: any) => transformToTreeItem(f, item.id) // creates child items (f is the parent item as a whole and item.id is the parent id)
		);

		const rawFiles = node.childrenFiles || node.files || [];
		const fileChildren = rawFiles.map((file: any) => ({
			id: file.id || file._id || Math.random().toString(),
			name: file.name || "Unnamed File",
			type: "file" as ItemType,
			sort_order: file.sort_order ?? 0,
			parentFolder: item.id,
			children: [] // files usually have empty children arrays
		}));

		item.children = [...folderChildren, ...fileChildren].sort(sortItemsByTypeAndOrder);

		return item;
	}

	// sorts the item based on the sort_order value in each group (file and folder)
	function sortItemsByTypeAndOrder(a: TreeItem, b: TreeItem): number {
		try {
			// sets priority so folders come first and then files
			if (a.type === "folder" && b.type === "file") return -1;
			if (a.type === "file" && b.type === "folder") return 1;

			// if value null or undefined set as very high number so it is pushed to the bottom
			const orderA = a.sort_order ?? 999999;
			const orderB = b.sort_order ?? 999999;

			// log item name if value null or undefined
			if (a.sort_order === null || a.sort_order === undefined) {
				console.log(
					`%c ${a.name} is null or undefined --> to bottom`,
					"background: #FFFFFF; color: #FF0000; font-weight: bold;"
				);
			}
			if (b.sort_order === null || b.sort_order === undefined) {
				console.log(
					`%c ${b.name} is null or undefined --> to bottom`,
					"background: #FFFFFF; color: #FF0000; font-weight: bold;"
				);
			}

			// log item names if both have the same sort_order value
			if (orderA === orderB && a.id !== b.id) {
				console.log(
					`%c ${a.name} and ${b.name} have the same ${orderA} `,
					"background: #FFFFFF; color: #FF0000; font-weight: bold;"
				);
				// sorts alphabetical if both have the same sort_order value
				return a.name.localeCompare(b.name);
			}

			// if negative order stays if positive B moves in front of A
			// 3 - 5 = -2 --> negative order stays
			// 10 - 2 = 8 --> positive B moves in front of A
			return orderA - orderB;
		} catch (error) {
			console.log(
				`%c sortItemsByTypeAndOrder failed: ${error}`,
				"background: #FFFFFF; color: #FF0000; font-weight: bold;"
			);
			return 0;
		}
	}

	// get file content
	async function getFileContent(id: string) {
		try {
			const response = await apiFetch(`/editor-api/get-file-content/${id}`, {
				method: "GET",
				credentials: "include",
				headers: {
					"Content-Type": "text/plain"
				}
			});
			if (response.ok) {
				const result = await response.text();
				return result;
			} else {
				errorModal = true;
				errorModalMessage = response.statusText;
				errorModalStatus = response.status;
			}
		} catch (error) {
			console.log(error);
			errorModal = true;
			errorModalMessage = "unable to get file content: " + error;
			errorModalStatus = null;
		}
	}

	// ----------------------------------- logic/ Functions -----------------------------------

	async function handleFileClick(file: TreeItem) {
		try {
			ignoreNextUrlChange = true;
			if (activeFile?.id === file.id) {
				console.log("same file", file.id);
			}
			await openFileContent(file);
			const itemPath = getPathByUuid(file.id);
			goto(`/editor/${itemPath}`, {
				noScroll: true
			});
			/* for later maybe i did all in this function
			else if (file.content !== undefined) {
				// file content is undefined 
				// if it was already clicked the active file content isnt undefined it is defined 
				// so if the file content isnt defined you get the file content in the else part
				console.log("already loaded once before", file.id);
				await openFileContent(file);
				activeFile = file;
				file.content = file.content;
				// how can i put the call function plus goto into one thing so it isnt twice here -----------------------------
				const itemPath = getPathByUuid(file.id);
				goto(`/editor/${itemPath}`, { 
					noScroll: true 
				});
			} else {
				activeFile = file;
				const fileContent = await getFileContent(file.id);
				if (fileContent === undefined) {
					throw new Error("file content is undefined??");
				} else {
					file.content = fileContent;
					const itemPath = getPathByUuid(file.id); // -----------------------------
					goto(`/editor/${itemPath}`, { 
						noScroll: true 
					});
				}
			}*/
		} catch (error) {
			errorModalMessage = "file click failed";
			errorModalStatus = null;
			errorModal = true;
		}
	}

	async function openFileContent(file: TreeItem) {
		activeFile = file;
		if (file.content !== undefined) {
			file.content = file.content;
		} else {
			const fileContent = await getFileContent(file.id);
			if (fileContent === undefined) {
				throw new Error("file content is undefined??");
			} else {
				file.content = fileContent;
			}
		}
	}

	function getPathByUuid(targetId: string): string | null {
		// Inner helper to handle the recursion through children
		function search(items: TreeItem[]): string | null {
			for (const item of items) {
				if (item.id === targetId) return item.name;

				if (item.type === "folder" && item.children?.length) {
					const childPath = search(item.children);
					if (childPath) return `${item.name}/${childPath}`;
				}
			}
			return null;
		}

		return search(tree); // Directly uses your global 'tree' rune
	}

	function openSidebarMenu(e: MouseEvent, item: TreeItem | null = null) {
		e.preventDefault();
		e.stopPropagation();
		contextTarget = item;
		menuPos = { x: e.clientX, y: e.clientY };
		menuVisible = true;
		showChoiceMenu = false;
		// need to do this $state.snapshot(var) to log runes
		//console.log($state.snapshot(item));
	}

	function triggerAction(action: typeof modalAction, parentId: string | null = null) {
		try {
			// for when try to do action so input field show
			modalAction = action;
			pendingParentId = parentId; // its not for everyone the parent id and for rename and delete the value isnt even used
			menuVisible = false;
			showChoiceMenu = false;
			modalInput = ""; // to ensure it has the correct name

			switch (action) {
				case "file":
					console.log("Action: Create File triggerAction");
					showNamingModal = true;
					break;
				case "folder":
					console.log("Action: Create Folder triggerAction");
					showNamingModal = true;
					break;
				case "rename":
					console.log("Action: Rename triggerAction");
					modalInput = contextTarget!.name; // i know contexttarget exists because rename option is only available after clicking on a file
					showNamingModal = true;
					break;
				case "delete":
					console.log("Action: Delete triggerAction");
					showDeleteConfirmModal = true;
					break;
				default:
					modalInput = "";
					errorModalMessage = "unknown action type!";
					errorModalStatus = null;
					errorModal = true;
					console.warn("unknown action type:", action);
					return;
			}
		} catch (error) {
			errorModalMessage = "modal cant be opened";
			errorModalStatus = null;
			errorModal = true;
		}
	}

	// not relly confirm modal rather a confirm name input modal or something because this doesnt apply for delete
	function confirmModal() {
		try {
			// new test logic
			//if (!contextTarget) return; //! check if logic is good
			const target = contextTarget;
			if ((modalAction === "rename" || modalAction === "delete") && !target) {
				console.error("Missing contextTarget for this action");
				return;
			}
			switch (
				modalAction // send api request for update and update the item locally for performance
			) {
				case "file":
					console.log("Action: Create File");
					createItem(modalInput.trim(), pendingParentId, "file");
					break;
				case "folder":
					console.log("Action: Create Folder");
					createItem(modalInput.trim(), pendingParentId, "folder");
					break;
				case "rename":
					console.log("Action: Rename");
					if (!target) return;
					renameItem(contextTarget!.id, modalInput.trim(), target.type); // rename doesnt show up if there is no item in as contextarget
					break;
				case "delete":
					console.log("Action: Delete");
					if (!target) return;
					deleteItem(contextTarget!.id, target.type); // delete doesnt show up if there is no item in as contextarget
					break;
				default:
					modalInput = "";
					errorModalMessage = "unknown action type!";
					errorModalStatus = null;
					errorModal = true;
					console.warn("unknown action type:", modalAction);
					return;
			}
		} catch (error) {
			errorModalMessage = "modal cant be confirmed";
			errorModalStatus = null;
			errorModal = true;
		}
	}

	function isReservedName(name: string): boolean {
		// list of reserved names (they could be troubeling if used)
		const forbidden = ["admin", "root", "system", "config", "bin", "body", "undefined", "null", "none"];
		// return boolean
		return forbidden.includes(name.toLowerCase().trim());
	}

	function isValidItemName(name: string): boolean {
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

	/* ------------------------------------------------------------------------ CREATE ------------------------------------------------------------------------*/
	// parentId: string | null = null is better than without = null because then is var null and not existing
	async function createItem(name: string, parentId: string | null = null, type: "folder" | "file") {
		try {
			console.log("-------------------------------------------------");
			console.log(parentId);
			console.log("-------------------------------------------------");
			const newName = name; // eliminate whitespaces
			if (!newName) throw new Error("empty input");
			if (!isValidItemName(newName)) throw new Error("invalid name");
			/* ------------------------------------------- file ------------------------------------------- */
			if (type === "file") {
				console.log(name);
				console.log(parentId);
				const response = await apiFetch(`/editor-api/create-file/`, {
					method: "POST",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					},
					body: JSON.stringify({
						name: name,
						parentId: parentId
					})
				});
				const result = await response.json();
				if (response.ok) {
					// extract item from api response
					// add type
					const newFileItem: TreeItem = {
						...result,
						type: "file",
						parentFolder: result.parent_folder
					};
					addItemToTree(newFileItem);
				} else {
					throw new Error("create file request failed");
				}
				/* ------------------------------------------- folder ------------------------------------------- */
			} else if (type === "folder") {
				const response = await apiFetch(`/editor-api/create-folder/`, {
					method: "POST",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					},
					body: JSON.stringify({
						name: name,
						parentId: parentId
					})
				});
				const result = await response.json();
				if (response.ok) {
					// extract item from api response
					// add type, expanded and children
					const newFolderItem: TreeItem = {
						...result[0],
						type: "folder",
						parentFolder: result[0].parent_folder,
						expanded: true,
						children: []
					};
					addItemToTree(newFolderItem);
				} else {
					throw new Error("create folder request failed");
				}
			} else {
				throw new Error("item type doesnt match");
			}
			showNamingModal = false;
			modalInput = "";
		} catch (error) {
			errorModalMessage = "create item error\n" + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}

	function addItemToTree(newItem: TreeItem) {
		try {
			if (newItem.parentFolder) {
				const addRecursively = (items: TreeItem[]): boolean => {
					for (const item of items) {
						// search for the item which has the same id as the newItem.parentId
						if (item.id === newItem.parentFolder) {
							// if found inject child item / new item
							item.children = [
								...(item.children || []),
								{
									...newItem,
									children: []
								} // add children array to item for later
							];
							item.expanded = true; // auto expand to find it faster
							return true;
						}
						// if not found dive deeper
						if (item.children && addRecursively(item.children)) return true;
					}
					return false;
				};
				const found = addRecursively(tree);
				if (!found) {
					console.warn("could not find parent folder in the current tree.");
				}
				// force svelete to update
				tree = [...tree];
			} else {
				// if parent folder is root then add to root
				tree = [...tree, { ...newItem, children: [] }];
			}
		} catch (error) {
			errorModalMessage = "couldnt add item to tree\n" + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}

	/* ------------------------------------------------------------------------ RENAME ------------------------------------------------------------------------*/
	async function renameItem(id: string, newName: string, type: "file" | "folder") {
		try {
			if (!newName) {
				console.log("empty input");
				throw new Error("empty input");
			}
			console.log("rename" + newName + "|");

			/* ------------------------------------------- file ------------------------------------------- */
			if (type === "file") {
				const response = await apiFetch(`/editor-api/rename-file/${id}`, {
					method: "PUT",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					},
					body: JSON.stringify({
						newName: newName
					})
				});
				const result = await response.json();
				console.log(result[0]);
				if (response.ok) {
					renameItemInTree(result[0].id, result[0].name);
					if (activeFile && activeFile.id === id) {
						activeFile.name = result[0].name;
						const newPath = getPathByUuid(id);
						if (newPath) {
							// updates the url and the ignoreNextUrlChange is so the router doenst think it should do something because it doesnt have to do anything
							ignoreNextUrlChange = true;
							replaceState(`/editor/${newPath}`, {});
							// this will show a warning and i think it deletes the history so you cant use the buttons then
							// history.replaceState({}, '', `/editor/${newPath}`);
						}
					}
				} else {
					throw new Error("delete file request failed");
				}
				/* ------------------------------------------- folder ------------------------------------------- */
			} else if (type === "folder") {
				const response = await apiFetch(`/editor-api/rename-folder/${id}`, {
					method: "PUT",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					},
					body: JSON.stringify({
						newName: newName
					})
				});
				const result = await response.json();
				console.log(result[0]);
				if (response.ok) {
					renameItemInTree(result[0].id, result[0].name);
					if (activeFile && activeFile.id === id) {
						activeFile.name = result[0].name;
						const newPath = getPathByUuid(id);
						if (newPath) {
							// updates the url and the ignoreNextUrlChange is so the router doenst think it should do something because it doesnt have to do anything
							ignoreNextUrlChange = true;
							replaceState(`/editor/${newPath}`, {});
							// this will show a warning and i think it deletes the history so you cant use the buttons then
							// history.replaceState({}, '', `/editor/${newPath}`);
						}
					}
				} else {
					throw new Error("delete folder request failed");
				}
			} else throw new Error("item type doesnt match");

			showNamingModal = false;
			modalInput = "";
		} catch (error) {
			errorModalMessage = "couldnt rename item \n" + error;
			errorModalStatus = null;
			errorModal = true;
			modalInput = ""; // is this needed because idk if both are there and if you close the error if the naming modal is still there if yes then dont
		}
	}

	function renameItemInTree(targetId: string, newName: string) {
		try {
			const renameRecursively = (items: TreeItem[]): TreeItem[] => {
				return items.map((item) => {
					// if id match then return the item with the new name
					if (item.id === targetId) {
						return { ...item, name: newName };
					}
					// if id doesnt match then search deeper
					if (item.children && item.children.length > 0) {
						return {
							...item,
							children: renameRecursively(item.children)
						};
					}
					// if no id matches return item as it is/was
					return item;
				});
			};

			// force svelete to update
			tree = [...renameRecursively(tree)];
		} catch (error) {
			errorModalMessage = "Could not rename item\n" + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}

	/* ------------------------------------------------------------------------ DELETE ------------------------------------------------------------------------*/
	async function deleteItem(id: string, type: "folder" | "file") {
		try {
			/* ------------------------------------------- file ------------------------------------------- */
			if (type === "file") {
				const response = await apiFetch(`/editor-api/delete-file/${id}`, {
					method: "DELETE",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					}
				});
				const result = await response.json();
				if (response.ok) {
					removeItemFromTree(result[0].id);
				} else {
					throw new Error("delete file request failed");
				}
				/* ------------------------------------------- folder ------------------------------------------- */
			} else if (type === "folder") {
				const response = await apiFetch(`/editor-api/delete-folder/${id}`, {
					method: "DELETE",
					credentials: "include",
					headers: {
						"Content-Type": " application/json"
					}
				});
				const result = await response.json();
				if (response.ok) {
					removeItemFromTree(result);
				} else {
					throw new Error("delete folder request failed");
				}
			} else {
				throw new Error("item type doesnt match");
			}
			console.log("item deleted", contextTarget!.id);
			showDeleteConfirmModal = false;
		} catch (error) {
			errorModalMessage = "delete item error\n" + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}

	function removeItemFromTree(targetId: string) {
		try {
			// remove function
			const filterTree = (items: TreeItem[]): TreeItem[] => {
				return items
					.filter((item) => item.id !== targetId) // remove item
					.map((item) => ({
						// check the left items
						...item,
						children: filterTree(item.children || []) // search in children
					}));
			};

			// force svelte to relaod tree and run remove function
			tree = [...filterTree(tree)];
		} catch (error) {
			errorModalMessage = "could not remove item from tree\n" + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}

	/* ------------------------------------------------------------------------ SAVE FILE ------------------------------------------------------------------------*/
	async function saveFile() {
		if (!activeFile) return; // if no file is selected
		isSaving = true;
		console.log("-------------------------------------------------");
		console.log("Saved:", activeFile.name);
		console.log(activeFile.content);
		console.log("-------------------------------------------------");
		const fileContent = activeFile.content;
		const fileId = activeFile.id;

		try {
			const response = await apiFetch(`/editor-api/save-file-content/${fileId}`, {
				method: "PUT",
				credentials: "include",
				headers: {
					"Content-Type": "text/plain"
				},
				body: fileContent
			});
			if (response.ok) {
				const result = await response.text();
				console.log(result);
				// if 204 is returned no text is displayed even if res.status(204).send("no content test")
				// the message isnt displayed but when the status is 200 the text would be displayed
			} else throw new Error("api request failed");
		} catch (error) {
			console.log(error);
			errorModal = true;
			errorModalMessage = "file couldnt be saved";
			errorModalStatus = null;
		} finally {
			isSaving = false;
		}
	}

	/* ------------------------------------------------------------------------ MOVE ITEM ------------------------------------------------------------------------*/
	async function moveItem(targetId: string | null = null, direction: "up" | "down") {
		try {
			console.log("target id:", targetId);
			console.log("direction:", direction);
			// recursivly searches for the id in the tree and if found return the whole array in which the id is (with this it also returns its siblings)
			// search in own depth then in the children of folders and so on
			const findInTree = (items: TreeItem[]): { item: TreeItem; siblings: TreeItem[] } | null => {
				for (const node of items) {
					if (node.id === targetId) return { item: node, siblings: items };
					if (node.children) {
						const found = findInTree(node.children);
						if (found) return found;
					}
				}
				return null;
			};

			// run the function and then look for error and assigne item and siblings
			const context = findInTree(tree);
			if (!context) throw new Error("item and its siblings couldnt be found in the tree");

			const { item, siblings } = context;

			// create siblings array with only items with the same type
			const sameTypeSiblings: TreeItem[] = siblings.filter((s) => s.type === item.type).sort(sortItemsByTypeAndOrder);

			// search for neighbour
			const currentIndex = sameTypeSiblings.findIndex((s) => s.id === targetId);

			// check if item is already at the very top or bottom
			if (direction === "up" && currentIndex === 0) {
				console.warn(`${item.name} is already at the very top`);
				return;
			}
			if (direction === "down" && currentIndex === sameTypeSiblings.length - 1) {
				console.warn(`${item.name} is already at the very bottom`);
				return;
			}

			// determine wheter the item above or below is the item the target should swap with
			let neighborIndex;
			if (direction === "up") {
				neighborIndex = currentIndex - 1;
			} else {
				neighborIndex = currentIndex + 1;
			}
			const neighbor = sameTypeSiblings[neighborIndex];

			// store values
			const oldItemOrder = item.sort_order;
			const oldNeighborOrder = neighbor.sort_order;

			// api call the data changes/ updates in backend too
			const response = await apiFetch("http://localhost:3000/editor-api/swap-sort-order", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": " application/json"
				},
				body: JSON.stringify({
					type: item.type,
					updates: [
						{ id: item.id, sort_order: item.sort_order },
						{ id: neighbor.id, sort_order: neighbor.sort_order }
					]
				})
			});
			console.log("---------------------------------");
			console.log(response);
			if (response.ok) {
				// updates sort_order and therefore updates the tree in sidepanel
				item.sort_order = oldNeighborOrder;
				neighbor.sort_order = oldItemOrder;
				tree = [...tree];
				siblings.sort(sortItemsByTypeAndOrder);
			} else throw new Error("swap sor_order api request failed");
		} catch (error) {
			console.log(error);
			errorModal = true;
			errorModalMessage = "swap sort_order failed: " + error;
			errorModalStatus = null;
		}
	}

	let splitPercent = $state(50);
	let isDragging = $state(false);
	function startDragging(e: MouseEvent) {
		isDragging = true;
		e.preventDefault();
	}
	function onMouseMove(e: MouseEvent) {
		if (!isDragging) return;
		const sidebarWidth = sidebarOpen ? 260 : 0;
		const availableWidth = window.innerWidth - sidebarWidth;
		const mouseXRelative = e.clientX - sidebarWidth;
		const newPercent = (mouseXRelative / availableWidth) * 100;
		if (newPercent > 10 && newPercent < 90) {
			splitPercent = newPercent;
		}
	}

	function stopDragging() {
		isDragging = false;
	}

	let processedContent = $derived(activeFile?.content?.replace(/\n/g, "  \n") || "");

	function focusElement(node: HTMLElement) {
		node.focus();
	}

	function closeAllPopups() {
		if (errorModal && showNamingModal) {
			errorModal = false;
			return;
		}
		showDatePicker = false;
		showNamingModal = false;
		showDeleteConfirmModal = false;
		showChoiceMenu = false;
		errorModal = false;

		// Add any other popups here
	}
	async function handleKeyDown(event: KeyboardEvent) {
		const isSaveShortcut = (event.ctrlKey || event.metaKey) && event.key === "s";
		if (isSaveShortcut) {
			if (!activeFile) {
				console.log("No file open to save.");
				event.preventDefault(); // prevents the filemanager to pop up
				return;
			}
			event.preventDefault();
			await saveFile();
		}
	}
	function findItemByPath(pathParts: string[], itemName: string) {
		// define currentlevel
		let currentLevel = tree;

		// search through each folder
		// searches for the first name in path parts array and then goes to the next
		// because it know which folder is on which level and if it doesnt match the path in the url is wrong
		for (const folderName of pathParts) {
			console.log(
				`Searching for ${folderName} in`,
				currentLevel.map((i) => i.name)
			);
			const foundFolder = currentLevel.find((item) => item.name === folderName && item.type === "folder");
			// if undefined then return null --> error
			if (!foundFolder) {
				console.log(`folder: "${folderName}" not found at this level`);
				return null;
			}

			// define next folder to be searched
			currentLevel = foundFolder.children || [];
		}

		// now we are in correct folder therefore search for file
		const finalFile = currentLevel.find((item) => item.name === itemName && item.type === "file");

		if (!finalFile) {
			console.log(`file: "${finalFile}" not found at final level`);
			return null;
		}

		return finalFile || null;
	}

	/* ------------------------------------------------------------------------ DOWNLOAD ITEM ------------------------------------------------------------------------*/
	async function downloadItem() {
		try {
			if (!activeFile) return;
			const id = activeFile.id;
			console.log("Download Item ID:", activeFile.id);
			if (id) {
				const response = await apiFetch(`http://localhost:3000/editor-api/download/${id}`, {
					method: "GET",
					credentials: "include"
				});
				if (response.ok) {
					const result = await response.json();
					// create html object/ element a (<a> </a>)
					let link = document.createElement("a");
					// set the address of the element to the signed url
					link.href = result.signedUrl;
					// makes the link/ element invisible to the user
					link.style.display = "none";
					// creates the object in the DOM so it is clickable via code
					document.body.appendChild(link);
					// open link
					link.click();
					// remove the object from the page structure so html is clean
					document.body.removeChild(link);
					/* just for later ig
					// get data/ metadata from the the file (it calls the supabase server for this)
					const signedUrl = result.signedUrl;
          const fileResponse = await fetch(signedUrl);
          const blob = await fileResponse.blob();
          // creates the a link to the blob for download
          const url = window.URL.createObjectURL(blob);
					// a is the html object which opens the link 
					// it creates a html object a with the link as href
          const link = document.createElement('a');
          link.href = url;
          // define the name
          link.setAttribute('download', `${activeFile.name}.md`);
          // call the link to download
          document.body.appendChild(link);
          link.click();
          // cleanup
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
					*/
				} else throw new Error("couldnt get download url file");
			} else throw new Error("couldnt get item");
		} catch (error) {
			errorModalMessage = "md file download failed: " + error;
			errorModalStatus = null;
			errorModal = true;
		}
	}
	/* ------------------------------------------------------------------------ CREATE SHARED LINK ------------------------------------------------------------------------*/

	async function openSharedLinkModal() {
		selectedDate = null;
		showDatePicker = true;
	}

	async function createSharedLink(expiryDate: string | null) {
		try {
			showDatePicker = false;
			if (!activeFile) throw new Error("no active file");

			const fileId = activeFile.id;
			let finalDate: string | null = null;

			if (expiryDate) {
				const [year, month, day] = expiryDate.split("-").map(Number);
				finalDate = DateTime.fromObject(
					{ year, month, day, hour: 23, minute: 59, second: 59 },
					{ zone: "Europe/Berlin" }
				).toISO();
			} else finalDate = null;

			console.log(finalDate);

			const response = await apiFetch("http://localhost:3000/editor-api/create-shared-link", {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": " application/json"
				},
				body: JSON.stringify({
					fileId: fileId,
					expires_at: finalDate
				})
			});
			if (response.ok) {
				const result = await response.json();
				console.log(result);
				await copyToClipboard(`example.com/share/${result.data.token}`);
				showCopiedNotification = true;

				// Hide it after 2 seconds
				setTimeout(() => {
					showCopiedNotification = false;
				}, 2000);
			} else throw new Error("api request failed");
		} catch (error) {
			errorModalMessage = `create share link failed: ${error}`;
			errorModalStatus = null;
			errorModal = true;
		}
	}
	// copies a text to the clipboard and shows a notfication to show it copied something
	async function copyToClipboard(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			console.log("Text copied to clipboard!");
		} catch (error) {
			console.error("Failed to copy: ", error);
		}
	}

	//async function reloadTreeAndFileContent() {}

	// runs on initial page load (onMount) and onChange when a variable(rune) or store refrenced inside is changed
	$effect(() => {
		try {
			const rawPath = page.params.path;
			if (ignoreNextUrlChange) {
				// so this is only done on initial page load
				ignoreNextUrlChange = false; // reset the flag
				return;
			}
			if (isLoadingTree) return;
			if (rawPath) {
				// split the array and define the folders and the file name
				const pathParts = rawPath.split("/");
				const itemName = pathParts.pop();
				if (!itemName) throw new Error("cant get item name");

				// call function to recursivly search for the item
				const item = findItemByPath(pathParts, itemName);
				//console.log(item);
				if (!item) throw new Error("file couldnt be found");
				openFileContent(item); // idk why no await
			} else {
				// if you navigate with the arrows and the url ist editor/ the rawPath is undefined so active file needs to be null to show editor landing page
				activeFile = null;
			}
		} catch (error) {
			errorModalMessage = `initial page routing failed: ${error}`;
			errorModalStatus = null;
			errorModal = true;
		}
	});

	// on Mount to load data on loading website
	onMount(async () => {
		try {
			isLoadingTree = true;
			await loadTreeData();
		} catch (error) {
			console.error(error);
		} finally {
			isLoadingTree = false; // stop loading regardless of success/fail
		}
	});
</script>

<svelte:window
	onclick={() => {
		menuVisible = false;
		showChoiceMenu = false;
	}}
	onmousemove={onMouseMove}
	onmouseup={stopDragging}
	onkeydown={(e) => {
		if (e.key === "Escape") {
			closeAllPopups();
		}
		handleKeyDown(e);
	}}
/>

<div class="workspace" class:sidebar-closed={!sidebarOpen}>
	<aside class="sidebar" oncontextmenu={(e) => openSidebarMenu(e, null)}>
		<div class="tree-container">
			{#if isLoadingTree}
				<div class="loading-container">
					<span class="dot-loader">Loading</span>
				</div>
			{:else if tree.length === 0}
				<p>No files found.</p>
			{:else}
				{#each sortedTree as item, i (item.id)}
					{@render treeNode(item, [], i === sortedTree.length - 1)}
				{/each}
			{/if}
		</div>
		<div class="sidebar-footer">
			{#if showChoiceMenu}
				<div class="choice-popup">
					<button class="choice-popup-new-file" onclick={() => triggerAction("file", null)}>📄 File</button>
					<button class="choice-popup-new-folder" onclick={() => triggerAction("folder", null)}>📁 Folder</button>
				</div>
			{/if}
			<button
				class="btn-new"
				onclick={(e) => {
					e.stopPropagation();
					showChoiceMenu = !showChoiceMenu;
				}}
			>
				+ NEW
			</button>
		</div>
	</aside>
	<main class="main-content">
		<header class="top-bar">
			<button class="toggle-btn" onclick={() => (sidebarOpen = !sidebarOpen)}>
				{sidebarOpen ? "«" : "»"}
			</button>
			<div class="path">~/ {activeFile?.name || "editor"}</div>
			<div class="mode-toggles">
				<button class="btn-editor" class:active={viewMode === "editor"} onclick={() => (viewMode = "editor")}
					>Editor</button
				>
				<button class="btn-split" class:active={viewMode === "split"} onclick={() => (viewMode = "split")}>Split</button
				>
				<button class="btn-preview" class:active={viewMode === "preview"} onclick={() => (viewMode = "preview")}
					>Preview</button
				>
			</div>
			<!-- the onlclick arrow function allows me to pass data to the function 
			(also it isnt looked at at the creation of the html structure it only calls/ executes the function if the click happend) and 
			the activeFile && says if activeFile is true (exists) and the function does too then execute the function -->
			<button class="btn-shared-link" disabled={!activeFile} onclick={() => activeFile && openSharedLinkModal()}>
				Share
			</button>
			<!--<button class="btn-reload" disabled={!activeFile} onclick={reloadTreeAndFileContent}> Reload </button>-->
			<button class="btn-download" disabled={!activeFile} onclick={downloadItem}> Download </button>
			<button class="save-btn" disabled={!activeFile} class:saving={isSaving} onclick={saveFile}>
				{#if isSaving}
					<span class="dot-loader">Saving</span>
				{:else}
					Save
				{/if}
			</button>
		</header>
		<div class="stage">
			{#if !activeFile}
				<div class="welcome-screen">
					<div class="icon">📄</div>
					<h2>No file selected</h2>
					<p>Select a file from the sidebar or create a new one to begin.</p>
				</div>
			{:else}
				{#if viewMode !== "preview"}
					<div class="panel editor" style:width={viewMode === "split" ? `${splitPercent}%` : "100%"}>
						<textarea bind:value={activeFile.content} spellcheck="false"></textarea>
					</div>
				{/if}
				{#if viewMode === "split"}
					<div
						role="slider"
						aria-label="Resize panels"
						aria-valuenow={splitPercent}
						aria-valuemin="10"
						aria-valuemax="90"
						tabindex="0"
						class="resizer-handle"
						class:is-dragging={isDragging}
						onmousedown={startDragging}
						onkeydown={(e) => {
							if (e.key === "ArrowLeft") splitPercent = Math.max(10, splitPercent - 1);
							if (e.key === "ArrowRight") splitPercent = Math.min(90, splitPercent + 1);
						}}
					>
						<div class="line"></div>
					</div>
				{/if}
				{#if viewMode !== "editor"}
					<div
						class="panel preview"
						class:split-view={viewMode === "split"}
						class:full-view={viewMode === "preview"}
						style:width={viewMode === "split" ? `${100 - splitPercent}%` : "100%"}
					>
						<div class="preview-inner">
							<SvelteMarkdown source={processedContent} options={{ gfm: true, breaks: true } as any} />
							<!--
							<SvelteMarkdown source={processedContent} options={{ breaks: true, gfm: true }} />
							-->
						</div>
					</div>
				{/if}
			{/if}
		</div>
	</main>
</div>

{#if menuVisible}
	<div class="context-menu" style:top="{menuPos.y}px" style:left="{menuPos.x}px">
		{#if contextTarget}
			{@const targetItem = contextTarget}
			<button onclick={() => triggerAction("rename")}>✎ Rename</button>
			{#if contextTarget.type === "folder"}
				<button onclick={() => triggerAction("file", targetItem.id)}>📄 New Sub-file</button>
				<button onclick={() => triggerAction("folder", targetItem.id)}>📁 New Sub-folder</button>
			{/if}
			<hr />
			<!-- this is for the border above the two move buttons -->
			<button class="menu-item" onclick={() => moveItem(targetItem.id, "up")}>
				<span class="shortcut">▲</span>
				<span>Move Up</span>
			</button>
			<button class="menu-item" onclick={() => moveItem(targetItem.id, "down")}>
				<span class="shortcut">▼</span>
				<span>Move Down</span>
			</button>
			<hr />
			<!-- this is for the border above the delete -->
			<button class="danger" onclick={() => triggerAction("delete", targetItem.id)}>✕ Delete</button>
		{:else}
			<button onclick={() => triggerAction("file", null)}>📄 New File</button>
			<button onclick={() => triggerAction("folder", null)}>📁 New Folder</button>
		{/if}
	</div>
{/if}

{#if showNamingModal}
	<div class="modal-overlay">
		<div class="modal">
			<h3>{modalAction.toUpperCase()} NAME</h3>
			<input bind:value={modalInput} use:focusElement onkeydown={(e) => e.key === "Enter" && confirmModal()} />
			<div class="modal-btns">
				<button onclick={() => (showNamingModal = false)}>CANCEL</button>
				<button class="confirm" onclick={confirmModal}>CONFIRM</button>
			</div>
		</div>
	</div>
{/if}

<!-- ------------------- maybe implement in triggerActionFunction ------------------- -->
{#if showDeleteConfirmModal}
	<div class="modal-overlay">
		<!-- ------------------- display item name with variable ------------------------------------------------------------------------------------------------------- -->
		<div class="delete-confirm-modal">
			<h3>Do you really want to delete this item</h3>
			<div class="modal-btns">
				<button onclick={() => (showDeleteConfirmModal = false)}>CANCEL</button>
				<button class="confirm" onclick={confirmModal}>CONFIRM</button>
			</div>
		</div>
	</div>
{/if}

<!-- ------------------- error Modal/ Pop up ------------------- -->
{#if errorModal}
	<div class="modal-overlay">
		<div class="error-modal">
			<h3>an error occurred</h3>
			<p>{errorModalMessage}</p>
			<p>{errorModalStatus}</p>
			<div class="modal-btns">
				<button onclick={() => (errorModal = false)}>ok</button>
			</div>
		</div>
	</div>
{/if}

<!-- ------------------- tree side panel ------------------- -->
{#snippet treeNode(item: TreeItem, parents: boolean[] = [], isLast = false)}
	<button
		type="button"
		class="tree-row"
		class:active={activeFile?.id === item.id}
		onclick={(e) => {
			e.stopPropagation();
			if (item.type === "folder") {
				item.expanded = !item.expanded;
			} else {
				// maybe put logic here because this the very first code it would trigger after click on file in sidepanel
				handleFileClick(item);
			}
		}}
		oncontextmenu={(e) => openSidebarMenu(e, item)}
	>
		<!-- ------------------- for tree ascii character logic ------------------- -->
		<span class="tree-structure" class:indent-guide={parents.length > 0}>
			{#each parents as isParentLast, i}
				{#if i > 0}
					<span class="guide-char">{isParentLast ? "  " : "│"}</span>
				{/if}
			{/each}

			{#if parents.length > 0}
				<span class="guide-char">{isLast ? "└─" : "├─"}</span>
			{/if}
		</span>
		<span class="tree-icon">
			{#if item.type === "folder"}
				{item.expanded ? "▼" : "▶"} 📁
			{:else}
				📄
			{/if}
		</span>
		<span class="tree-label">{item.name}</span>
	</button>
	<!-- ------------------- datepicker pop up ------------------- -->
	{#if showDatePicker}
		<div class="modal-overlay">
			<div class="modal-box share-modal">
				<h3>Set Expiration Date</h3>
				<p>Select a date or leave empty for no expiration.</p>

				<input type="date" class="date-input-dark" bind:value={selectedDate} />

				<div class="modal-footer">
					<button class="cancel-btn" onclick={() => (showDatePicker = false)}> Cancel </button>
					<button class="confirm-btn" onclick={() => createSharedLink(selectedDate)}> Confirm </button>
				</div>
			</div>
		</div>
	{/if}

	{#if showCopiedNotification}
		<div class="copied-notification">link copied to clipboard!!!!!!!!!!!!!</div>
	{/if}

	{#if item.type === "folder" && item.expanded && item.children}
		{#each item.children as child, i (child.id)}
			{@render treeNode(
				child,
				/* Only add to the parents array if we aren't at the root, 
         or adjust the array to skip the root's 'virtual' line */
				[...parents, isLast],
				i === item.children.length - 1
			)}
		{/each}
	{/if}
{/snippet}

<style>
	/* style is with ai (--> not a designer) */
	/* check if there are css object double and if so merge them 
	so if test1 and test2 both have a object but they have the same style then merge them into one*/
	:global(*) {
		scrollbar-width: thin;
		scrollbar-color: #333338 transparent;
	}
	:global(*::-webkit-scrollbar) {
		width: 4px;
	}
	:global(*::-webkit-scrollbar-thumb) {
		background: #333338;
	}
	.workspace {
		display: flex;
		height: 100%;
		background: #0e0e10;
		color: #e8e6e0;
		font-family: "JetBrains Mono", monospace;
		overflow: hidden;
	}
	.sidebar {
		width: 260px;
		background: #161618;
		border-right: 1px solid #808080;
		display: flex;
		flex-direction: column;
		transition: margin-left 0.2s;
		position: relative;
	}
	.sidebar-closed .sidebar {
		margin-left: -260px;
	}
	.tree-container {
		flex: 1;
		overflow-y: auto;
		display: grid;
	}
	.tree-row {
		background: transparent;
		border: none;
		text-align: left;
		font-family: inherit;
		cursor: pointer;
		outline: none;
		height: 32px;
		gap: 8px;
		font-size: 12px;
		color: #efefef;
		border-left: 2px solid transparent;
		border-top: 1px solid #808080;
		border-bottom: 1px solid #808080;
		padding-left: 0px;
		display: flex;
		align-items: center;
		white-space: nowrap;
		min-width: 100%;
		width: max-content;
	}
	.tree-container button + button {
		border-top: none;
	}
	.tree-row:hover {
		background: #8080804a;
		color: #e8e6e0;
	}
	.tree-row.active {
		color: #e8a020;
		background: rgba(232, 160, 32, 0.05);
		border-left-color: #e8a020;
	}
	.tree-structure {
		font-family: monospace;
		color: #666;
		margin-right: 4px;
		white-space: pre;
		user-select: none;
		display: flex;
	}
	.tree-structure.indent-guide {
		margin-left: 12px;
	}
	.guide-char {
		display: inline-block;
		width: 0;
		flex-shrink: 0;
		text-align: center;
		margin-right: 19px;
	}
	.guide-char + .guide-char {
		margin-right: 19px;
	}
	.tree-structure .guide-char:last-child {
		margin-right: 8px;
	}
	.sidebar-footer {
		padding: 15px;
		border-top: 1px solid #808080;
		position: relative;
	}
	.btn-new {
		width: 100%;
		padding: 8px;
		background: transparent;
		border: 1px solid #808080;
		color: #efefef;
		font-size: 12px;
		cursor: pointer;
	}
	.choice-popup {
		position: absolute;
		bottom: calc(100% + 5px);
		left: 15px;
		right: 15px;
		background: #1e1e22;
		/* tells on which layer the item is */
		z-index: 50;
	}
	/* its a rule so if a button is under another button the top boder is removed */
	/* the rule for were border-left: none if they were next to each other */
	.choice-popup button + button {
		border-top: none;
	}
	.choice-popup-new-file,
	.choice-popup-new-folder {
		width: 100%;
		padding: 10px;
		background: transparent;
		border: 1px solid #808080;
		color: #e8e6e0;
		text-align: left;
		font-size: 11px;
		cursor: pointer;
	}
	.main-content {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.top-bar {
		height: 42px;
		background: #161618;
		border-bottom: 1px solid #808080;
		display: flex;
		align-items: center;
	}
	.path {
		font-size: 11px;
		color: #efefef;
		margin-left: 15px;
	}
	.mode-toggles {
		display: flex;
		margin-left: auto;
		height: 100%;
	}
	.mode-toggles button + button {
		border-right: none;
	}
	.btn-editor,
	.btn-split,
	.btn-preview,
	.btn-download,
	/*.btn-reload,*/
	.btn-shared-link {
		background: transparent;
		border: none;
		border-left: 1px solid #808080;
		color: #cccccc;
		padding: 0 15px;
		cursor: pointer;
		font-size: 10px;
		height: 100%;
	}
	.btn-editor:hover,
	.btn-split:hover,
	.btn-preview:hover,
	.btn-download:hover:not(:disabled),
	/*.btn-reload:hover:not(:disabled),*/
	.btn-shared-link:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.1);
		color: #ffffff;
	}
	.btn-shared-link:active:not(:disabled),
	/*.btn-reload:active:not(:disabled),*/
	.btn-download:active:not(:disabled) {
		background: #e8a020;
		color: #000000;
	}
	.btn-download:disabled,
	.save-btn:disabled,
	/*.btn-reload:disabled,*/
	.btn-shared-link:disabled {
		color: #555555;
		cursor: not-allowed;
		opacity: 0.5;
	}
	.mode-toggles button.active {
		background: #e8a020;
		color: #000000;
		font-weight: bold;
	}
	.save-btn {
		height: 100%;
		width: 80px;
		position: relative;
		padding: 0;
		border: none;
		border-left: 1px solid #808080;
		background: transparent;
		color: #e8a020;
		cursor: pointer;
		font-size: 10px;
		font-weight: bold;
		display: flex;
		justify-content: center;
		align-items: center;
	}
	.save-btn:hover {
		background: rgba(255, 255, 255, 0.1);
	}
	.stage {
		flex: 1;
		display: flex;
		overflow: hidden;
		position: relative;
		width: 100%;
	}
	.panel {
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.panel.editor {
		min-width: 30%;
	}
	textarea {
		flex: 1;
		background: transparent;
		border: none;
		color: #efefef;
		padding: 30px;
		resize: none;
		outline: none;
		font-family: "JetBrains Mono", monospace;
		font-size: 13px;
		line-height: 1.8;
		overflow-y: auto;
	}
	.preview {
		background: #111113;
		overflow-y: auto;
	}
	.preview.split-view {
		overflow-x: none;
	}
	.preview.full-view,
	.preview-inner {
		margin: 0 auto;
	}
	.preview-inner {
		width: 100%;
		color: #efefef;
		padding: 2%;
		text-align: left;
		max-width: 90%;
		white-space: pre-wrap;
	}
	.panel.preview:not(.split-view) .preview-inner {
		height: 100%;
		border-left: 1px solid #808080;
		border-right: 1px solid #808080;
	}
	.panel.preview {
		min-width: 30%;
		overflow-wrap: break-word;
	}
	.resizer-handle {
		width: 10px;
		margin: 0 -5px;
		cursor: col-resize;
		z-index: 10;
		display: flex;
		justify-content: center;
	}
	.resizer-handle .line {
		width: 1px;
		height: 100%;
		background: #808080;
	}
	.resizer-handle:hover .line,
	.resizer-handle.is-dragging .line {
		background: #e8a020;
		width: 2px;
	}
	.resizer-handle:focus {
		outline: none;
	}
	.resizer-handle:focus-visible .line {
		background: #e8a020;
		box-shadow: 0 0 5px rgba(232, 160, 32, 0.5);
	}
	.context-menu {
		position: fixed;
		background: #161618;
		border: 1px solid #808080;
		z-index: 1000;
		padding: 4px 0;
		width: 140px;
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
	}
	/* idk if i should add borders between if so do with rule button + button | the existing line is "context-menu hr" */
	.context-menu button {
		width: 100%;
		text-align: left;
		background: transparent;
		border: none;
		color: #cccccc;
		padding: 6px 12px;
		font-size: 11px;
		cursor: pointer;
	}
	.context-menu button:hover {
		background: #1e1e22;
		color: #e8a020;
	}
	.context-menu hr {
		border: none;
		border-top: 1px solid #808080;
		margin: 4px 0;
	}
	.toggle-btn {
		margin-right: 12px;
		z-index: 100;
	}
	.toggle-btn {
		background: transparent;
		color: #e8a020;
		border: 1px solid rgba(232, 160, 32, 0.67);
		border-left: none;
		padding: 2px 10px;
		font-size: 16px;
		border-radius: 0 4px 4px 0;
		cursor: pointer;
		position: relative;
		transition: 0.3s;
	}
	.toggle-btn:hover {
		background: #e8a020;
		color: #000;
		box-shadow: 0 0 10px rgba(232, 160, 32, 0.4);
	}
	/* button layout in grey is minimalstic looks good but idk which to choose
	.toggle-btn {
		background: #1e1e22;
		color: #808080;
		border: 1px solid #808080;
		border-left: none; 
		border-radius: 0 4px 4px 0; 
		padding: 4px 8px;
		cursor: pointer;
		font-size: 14px;
		transition: all 0.2s ease;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 24px;
	}
	.toggle-btn:hover {
		color: #e8a020;
		border-color: #e8a020;
		background: rgba(232, 160, 32, 0.05);
	}*/
	.welcome-screen {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		text-align: center;
		user-select: none;
	}
	.welcome-screen .icon {
		font-size: 64px;
		margin-bottom: 20px;
		opacity: 0.5;
	}
	.welcome-screen h2 {
		font-family: "Syne", sans-serif;
		font-size: 18px;
		letter-spacing: 2px;
		text-transform: uppercase;
		margin-bottom: 8px;
		color: #808080;
	}
	.welcome-screen p {
		font-size: 12px;
		color: #808080;
	}
	/*-------------------------------- Name input for Item (Modal) --------------------------------*/
	.modal {
		background: #161618;
		border: 1px solid #efefef;
		padding: 25px;
		width: 360px;
		display: flex;
		flex-direction: column;
	}
	.modal-overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.85);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2000;
	}
	.modal-btns {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		margin-top: 10px;
	}
	.modal-btns button {
		padding: 8px 16px;
		font-family: "JetBrains Mono", monospace;
		font-size: 11px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s ease;
		border: 1px solid transparent;
		text-transform: uppercase;
		letter-spacing: 1px;
	}
	.modal-btns button:first-child {
		background: transparent;
		color: #808080;
	}
	.modal-btns button:first-child:hover {
		color: #efefef;
	}
	.modal-btns .confirm {
		background: var(--accent, #e8a020);
		color: #000;
		border-radius: 2px;
	}
	.modal-btns .confirm:hover {
		background: #fff;
		box-shadow: 0 0 15px rgba(232, 160, 32, 0.3);
	}
	.modal h3 {
		margin: 0 0 20px 0;
		font-family: "JetBrains Mono", monospace;
		font-size: 10px;
		font-weight: 800;
		color: #e8a020;
		letter-spacing: 3px;
		text-transform: uppercase;
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.modal h3::after {
		content: "";
		flex: 1;
		height: 1px;
		background: rgba(232, 160, 32, 0.2);
	}
	.modal input {
		box-sizing: border-box;
		width: 100%;
		background: #0e0e10;
		border: 1px solid #808080;
		color: #efefef;
		padding: 12px;
		outline: none;
		font-family: "JetBrains Mono", monospace;
		font-size: 13px;
		margin-bottom: 25px;
		transition: border-color 0.2s;
	}
	.modal input:focus {
		border-color: #e8a020;
	}
	/*-------------------------------- Name input for Item (Modal) --------------------------------*/
	.delete-confirm-modal {
		background: #161618;
		border: 1px solid #efefef;
		padding: 25px;
		width: fit-content;
		display: flex;
		flex-direction: column;
	}
	.delete-confirm-modal h3 {
		margin-top: 0px;
		font-family: "JetBrains Mono", monospace;
	}
	/*-------------------------------- error Modal --------------------------------*/
	.error-modal {
		background: #161618;
		border: 1px solid #efefef;
		padding: 25px;
		max-width: 32%;
		min-width: 20%;
		display: flex;
		flex-direction: column;
		font-family: "JetBrains Mono", monospace;
	}
	.error-modal h3 {
		margin-top: 0px;
	}
	.error-modal p {
		white-space: pre-line;
		margin-top: 0px;
	}
	.error-modal p + p {
		margin-bottom: 0px;
	}
	/* loading animation in sidepanel before/ while tree loads */
	.loading-container {
		padding: 20px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.dot-loader {
		font-family: "JetBrains Mono", monospace;
		color: #808080;
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		white-space: nowrap;
		font-weight: bold;
	}
	.dot-loader::after {
		content: "";
		position: absolute;
		width: 1.5em;
		text-align: left;
		animation: dots 1.5s steps(4, end) infinite;
	}
	@keyframes dots {
		0%,
		20% {
			content: ".";
		}
		40% {
			content: "..";
		}
		60% {
			content: "...";
		}
		80%,
		100% {
			content: "";
		}
	}
	.modal-box {
		background: white;
		padding: 24px;
		border-radius: 12px;
		display: flex;
		flex-direction: column;
		gap: 16px;
		color: #222;
		box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
	}
	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		margin-top: 8px;
	}
	.confirm-btn {
		background: #007bff;
		color: white;
		border: none;
		padding: 8px 16px;
		border-radius: 6px;
		cursor: pointer;
	}
	.copied-notification {
		position: fixed;
		top: 20px;
		left: 50%;
		transform: translateX(-50%);
		background: #333;
		color: white;
		padding: 8px 16px;
		border-radius: 4px;
		font-size: 0.85rem;
		box-shadow: none;
		z-index: 9999;
		pointer-events: none;
		animation: fadeInOutTop 2s ease-in-out forwards;
	}
	@keyframes fadeInOutTop {
		0% {
			opacity: 0;
			transform: translate(-50%, -10px);
		}
		15% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		85% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -10px);
		}
	}
	.modal-box.share-modal {
		background: #1e1e1e;
		padding: 24px;
		border-radius: 4px;
		display: flex;
		flex-direction: column;
		gap: 16px;
		color: #d4d4d4;
		border: 1px solid #333;
		box-shadow: none;
		font-family: "JetBrains Mono", monospace;
	}
	.modal-box h3 {
		margin: 0;
		color: #eeeeee;
	}
	.modal-box p {
		color: #808080;
		font-size: 0.85rem;
		margin: 0;
	}
	.date-input-dark {
		background: #252526;
		border: 1px solid #454545;
		color: #eeeeee;
		padding: 10px;
		border-radius: 4px;
		font-family: "JetBrains Mono", monospace;
		outline: none;
		cursor: pointer;
		color-scheme: dark;
		accent-color: #ff8c00;
	}
	.date-input-dark::-webkit-calendar-picker-indicator {
		cursor: pointer;
		filter: invert(0.5);
	}
	.date-input-dark::-webkit-datetime-edit-clear-button {
		color: #808080;
	}
	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		margin-top: 8px;
	}
	.modal-footer button {
		font-family: "JetBrains Mono", monospace;
		padding: 8px 18px;
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.85rem;
		transition: all 0.1s ease;
	}
	.modal-footer button:not(.confirm-btn) {
		background: transparent;
		border: 1px solid #454545;
		color: #808080;
	}
	.modal-footer button:not(.confirm-btn):hover {
		background: #333333;
		color: #ffffff;
		border-color: #666666;
	}
	.modal-footer .confirm-btn {
		background: #ff8c00;
		border: 1px solid #ff8c00;
		color: #000000;
		font-weight: bold;
	}
	.modal-footer .confirm-btn:hover {
		background: #e67e00;
		border-color: #e67e00;
	}
</style>
