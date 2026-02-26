<script lang="ts">
  import { env } from '$env/dynamic/public';
  // OR: import { PUBLIC_BEARER_TOKEN } from '$env/static/public';
</script>
<h1>editor</h1>
<button on:click={async () => {
  try {

    console.log(`Bearer ${env.PUBLIC_BEARER_TOKEN}`);
    const res = await fetch("http://localhost:3000/api/get-all-data-in-folder", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${env.PUBLIC_BEARER_TOKEN}`
      }
    });

    if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
    }

    const data = await res.json();
    console.log("Antwort von Ihrem Filemanager/Backend:", data);
  } catch (err) {
    console.error("Fehler:", err);
  }
}}>
  Test Backend
</button>