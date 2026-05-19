import { supabase } from "../../index.js";

export const sharedLink = {
  async getAll() {
    try {
      // getting all shared links data
      const linksResponse = await supabase.from("shared_links").select("*");
      if (linksResponse.error) throw linksResponse.error;
      const links = linksResponse.data;
      if (!links || links.length === 0) return { data: [], error: null };

      // puts all unique file_ids in an array (the Set removes/ prevents the dublicates from being put in the array)
      const fileIds = [...new Set(links.map((l) => l.file_id))];

      // gets all md_file names based on their id (array above)
      const filesResponse = await supabase
        .from("md_files")
        .select("id, name")
        .in("id", fileIds);

      if (filesResponse.error) throw filesResponse.error;
      const files = filesResponse.data;
      // merges the data from both database requests
      const formattedData = links.map((link) => {
        const fileMatch = files.find((f) => f.id === link.file_id);
        return {
          ...link,
          file_name: fileMatch ? fileMatch.name : "Unknown_File",
        };
      });
      return { data: formattedData, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error getting shared links data: " + error,
        status: 500,
      };
    }
  },

  async delete(id: string) {
    try {
      const deletedLink = await supabase
        .from("shared_links")
        .delete()
        .eq("id", id);
      if (deletedLink.error)
        return {
          data: null,
          error: "delete shared link failed" + deletedLink.error,
          status: 500,
        };
      return { data: deletedLink.statusText, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: "error getting shared links data: " + error,
        status: 500,
      };
    }
  },
};
/*
export async function getSharedLinksService() {
  try {
    // getting all shared links data
    const linksResponse = await supabase.from("shared_links").select("*");
    if (linksResponse.error) throw linksResponse.error;
    const links = linksResponse.data;
    if (!links || links.length === 0) return { data: [], error: null };

    // puts all unique file_ids in an array (the Set removes/ prevents the dublicates from being put in the array)
    const fileIds = [...new Set(links.map((l) => l.file_id))];

    // gets all md_file names based on their id (array above)
    const filesResponse = await supabase
      .from("md_files")
      .select("id, name")
      .in("id", fileIds);

    if (filesResponse.error) throw filesResponse.error;
    const files = filesResponse.data;
    // merges the data from both database requests
    const formattedData = links.map((link) => {
      const fileMatch = files.find((f) => f.id === link.file_id);
      return {
        ...link,
        file_name: fileMatch ? fileMatch.name : "Unknown_File",
      };
    });
    return { data: formattedData, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error getting shared links data: " + error,
      status: 500,
    };
  }
}

export async function deleteSharedLinkService(id: string) {
  try {
    const deletedLink = await supabase
      .from("shared_links")
      .delete()
      .eq("id", id);
    if (deletedLink.error)
      return {
        data: null,
        error: "delete shared link failed" + deletedLink.error,
        status: 500,
      };
    return { data: deletedLink.statusText, error: null, status: 200 };
  } catch (error) {
    return {
      data: null,
      error: "error getting shared links data: " + error,
      status: 500,
    };
  }
}
*/
