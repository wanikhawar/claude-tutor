<script lang="ts">
  import { api, errText, obsidianApp } from "../lib/api";
  import { NotePicker } from "../lib/pickers";
  import { store } from "../lib/store.svelte";
  import Clawd from "./Clawd.svelte";
  import Icon from "./Icon.svelte";

  const folders = api.folderSummary().filter((folder) => folder.count > 0);
  let query = $state("");
  const filter = $derived(query.trim().toLowerCase());
  let limit = $state(200);
  let chosen = $state<string[]>([]);
  let loading = $state(false);

  const shown = $derived(folders.filter(({ path }) => folderName(path).toLowerCase().includes(filter)));
  const total = $derived.by(() => {
    // Parent folders already include the notes in their selected descendants.
    const top = chosen.filter(
      (path) => !chosen.some((parent) => parent !== path && (parent === "/" || path.startsWith(parent + "/"))),
    );
    return top.reduce((count, path) => count + (folders.find((folder) => folder.path === path)?.count ?? 0), 0);
  });

  function folderName(path: string) {
    return path === "/" ? "Whole vault" : path;
  }

  function toggle(path: string) {
    chosen = chosen.includes(path) ? chosen.filter((item) => item !== path) : [...chosen, path];
  }

  async function prepare(addSource: () => Promise<unknown>) {
    if (loading) return;
    loading = true;
    try {
      await addSource();
      await store.refresh();
    } catch (error) {
      store.error = errText(error);
    } finally {
      loading = false;
    }
  }

  function chooseNote() {
    new NotePicker(
      obsidianApp(),
      (path) => api.inLibrary(path),
      (file) =>
        prepare(async () => {
          if (!(await api.addFile(file.path)).length) {
            store.error = `Couldn't find readable text in ${file.name}: ${api.skippedReason(file.path) ?? "no text found"}`;
          }
        }),
    ).open();
  }
</script>

<section class="setup">
  <header class="toolbar">
    <span class="brand">
      <span aria-hidden="true"><Clawd mood="encouraging" size={24} animate={false} follow={false} /></span>
      Claude Tutor
    </span>
    <span class="step" aria-current="step">Step 1 of 2</span>
  </header>

  <h1>Choose study folders</h1>
  <fieldset class="picker" aria-label="Vault folders" disabled={loading}>
    {#if folders.length > 8}
      <input
        type="search"
        placeholder="Filter folders"
        aria-label="Filter folders"
        bind:value={query}
        oninput={() => (limit = 200)}
      />
    {/if}
    <div class="choices">
      {#each shown.slice(0, limit) as folder (folder.path)}
        <label class="choice" title={folderName(folder.path)}>
          <input type="checkbox" checked={chosen.includes(folder.path)} onchange={() => toggle(folder.path)} />
          <span class="row-icon"><Icon name="folder" size={14} stroke={1.75} /></span>
          <span class="name">{folderName(folder.path)}</span>
          <span class="detail">{folder.count} {folder.count === 1 ? "file" : "files"}</span>
        </label>
      {:else}
        <p class="empty">
          {query.trim() ? "No folders match your search." : "No folders with study notes found."}
        </p>
      {/each}
      {#if shown.length > limit}
        <button class="btn sm ghost" onclick={() => (limit += 200)}>
          Show more ({shown.length - limit} remaining)
        </button>
      {/if}
    </div>
  </fieldset>

  <footer>
    <output>{total} {total === 1 ? "file" : "files"} in selected folders</output>
    {#if loading}
      <p class="caption" role="status">Finding notes…</p>
    {:else}
      <button class="btn primary" disabled={!chosen.length} onclick={() => prepare(() => store.configure(chosen))}>
        Choose notes <Icon name="arrow" size={15} />
      </button>
      <button class="btn ghost single" onclick={chooseNote}>
        <Icon name="file" size={14} />Choose an individual note or PDF
      </button>
    {/if}
    <p class="caption">You can also right-click a note and choose <b>Quiz me on this</b>.</p>
  </footer>
</section>

<style>
  .setup {
    display: grid;
    align-content: start;
    width: calc(100% - clamp(24px, 8cqi, 48px));
    max-width: 420px;
    margin: 14px auto 24px;
    font-size: 14px;
    line-height: 1.45;
  }
  .toolbar,
  .brand,
  .brand > span,
  .row-icon,
  .choice {
    display: flex;
    align-items: center;
  }
  .toolbar {
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
  }
  .brand {
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
  }
  .step,
  .caption,
  .detail,
  .empty {
    color: var(--text-2);
    font-size: 12px;
  }
  .step,
  .detail {
    white-space: nowrap;
  }
  .setup h1 {
    font-size: 20px;
  }
  .picker {
    min-width: 0;
    margin: 10px 0 0;
    padding: 0;
    border: 0;
  }
  input[type="search"] {
    width: 100%;
    margin-bottom: 6px;
  }
  .choices {
    max-height: 250px;
    overflow-y: auto;
  }
  .choice {
    gap: 8px;
    min-height: 34px;
    padding: 4px 8px;
    border-radius: 5px;
    font-size: 13px;
    cursor: pointer;
  }
  .choice:hover {
    background: var(--surface-2);
  }
  .choice:has(:checked) {
    background: var(--accent-soft);
  }
  .choice input {
    flex: none;
    margin: 0;
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row-icon {
    color: var(--text-2);
  }
  .empty {
    padding: 8px;
  }
  footer {
    display: grid;
    gap: 6px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--border);
  }
  output {
    font-size: 12px;
    font-weight: 600;
  }
  footer .btn {
    height: auto;
    min-height: 34px;
    padding: 5px 8px;
    text-align: center;
    white-space: normal;
  }
  footer .single {
    font-size: 12px;
  }
</style>
