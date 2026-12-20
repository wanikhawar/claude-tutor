<script lang="ts">
  import { onMount } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import type { NoteInfo } from "../lib/api";
  import { store } from "../lib/store.svelte";
  import Clawd from "./Clawd.svelte";
  import Icon from "./Icon.svelte";

  let { first = false }: { first?: boolean } = $props();
  const unread = $derived(store.unread);
  const picked = new SvelteSet<string>();
  let query = $state("");
  const filter = $derived(query.trim().toLowerCase());
  let limit = $state(200);
  const id = $props.id();
  let heading = $state<HTMLHeadingElement>();

  const provider = $derived(store.snap?.provider === "codex" ? "Codex" : "Claude");
  const selected = $derived(unread.filter(({ key }) => picked.has(key)).map(({ key }) => key));
  const shown = $derived(unread.filter(({ rel, title }) => `${rel} ${title}`.toLowerCase().includes(filter)));
  const groups = $derived.by(() => {
    const byFolder = new Map<string, NoteInfo[]>();
    for (const note of shown.slice(0, limit)) {
      const folder = note.rel.slice(0, Math.max(0, note.rel.lastIndexOf("/")));
      const existing = byFolder.get(folder);
      if (existing) existing.push(note);
      else byFolder.set(folder, [note]);
    }
    return [...byFolder];
  });

  onMount(() => {
    if (!first || !heading) return;
    const { activeElement, body } = heading.ownerDocument;
    if (!activeElement?.isConnected || activeElement === body) {
      heading.focus({ preventScroll: true });
    }
  });

  function toggle(key: string) {
    if (picked.has(key)) picked.delete(key);
    else picked.add(key);
  }

  function read() {
    if (!selected.length || store.indexing) return;
    void store.readSelected(selected);
    picked.clear();
  }
</script>

<section class="picker" class:first>
  {#if first}
    <header class="toolbar">
      <span class="brand">
        <span aria-hidden="true"><Clawd mood="encouraging" size={24} animate={false} follow={false} /></span>
        Claude Tutor
      </span>
      <span class="step" aria-current="step">Step 2 of 2</span>
    </header>
  {/if}

  <div class="content">
    {#if first}<h2 bind:this={heading} tabindex="-1">Choose notes to read</h2>{/if}
    <p class="caption" id={`${id}-provider`}>
      Your selected notes will be sent to {provider}.
    </p>
    <div class="choices">
      {#if unread.length > 8}
        <input
          type="search"
          placeholder="Filter notes"
          aria-label="Filter notes"
          bind:value={query}
          oninput={() => (limit = 200)}
        />
      {/if}
      <div class="list">
        {#each groups as [folder, notes] (folder)}
          <fieldset>
            <legend title={folder || undefined}>{folder || "Vault root"}</legend>
            {#each notes as note (note.key)}
              <label class="choice" title={note.rel}>
                <input type="checkbox" checked={picked.has(note.key)} onchange={() => toggle(note.key)} />
                <span class="row-icon"><Icon name="file" size={14} stroke={1.75} /></span>
                <span class="name">{note.title}</span>
                {#if note.kind === "pdf"}<span class="detail">PDF</span>{/if}
              </label>
            {/each}
          </fieldset>
        {:else}
          <p class="caption empty">No notes match your search.</p>
        {/each}
        {#if shown.length > limit}
          <button class="btn sm ghost" onclick={() => (limit += 200)}
            >Show more ({shown.length - limit} remaining)</button
          >
        {/if}
      </div>
    </div>
  </div>

  <footer>
    <div class="summary" {id}>
      <output>{selected.length} {provider} {selected.length === 1 ? "request" : "requests"}</output>
      <p class="caption">At least one per note</p>
    </div>
    <button
      class="btn primary"
      aria-describedby={first ? `${id}-provider ${id}` : id}
      disabled={!selected.length || !!store.indexing}
      onclick={read}
    >
      Read selected notes
    </button>
  </footer>
</section>

<style>
  .picker {
    min-width: 0;
    font-size: 14px;
    line-height: 1.45;
  }
  .first {
    width: 100%;
    max-width: 420px;
    margin-inline: auto;
  }
  .toolbar,
  .brand,
  .brand > span,
  .row-icon,
  .choice,
  .summary {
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
  legend {
    color: var(--text-2);
    font-size: 12px;
  }
  .step {
    white-space: nowrap;
  }
  .content h2 {
    margin-bottom: 4px;
  }
  .content h2:focus {
    outline: none;
  }
  .first h2 {
    font-size: 20px;
  }
  .choices {
    margin-top: 10px;
  }
  input[type="search"] {
    width: 100%;
    margin-bottom: 6px;
  }
  .list {
    max-height: 250px;
    overflow-y: auto;
  }
  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0 0 4px;
    border: 0;
  }
  legend {
    max-width: 100%;
    padding: 4px 8px 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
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
  footer .btn {
    height: auto;
    min-height: 34px;
    padding: 5px 8px;
    text-align: center;
    white-space: normal;
  }
  .summary {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 8px;
  }
  output {
    font-size: 12px;
    font-weight: 600;
  }
</style>
