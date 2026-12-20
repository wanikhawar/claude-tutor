<script lang="ts">
  import { store } from "../lib/store.svelte";
  import { api } from "../lib/api";
  import type { View } from "../lib/store.svelte";
  import Icon from "./Icon.svelte";
  import Ring from "./Ring.svelte";

  const v = $derived(store.view.name);
  const items = $derived([
    ["today", "Today", "home"],
    ...(store.plan ? [["session", "Session", "play"]] : []),
    ["teach", "Teach", "graduation"],
    ["library", "Library", "book"],
    ["mistakes", "Mistakes", "flag"],
  ] as [View["name"], string, string][]);

  function go(name: View["name"]) {
    store.view = { name };
  }
</script>

<div class="rail">
  <nav class="tabs" aria-label="Claude Tutor">
    {#each items as [name, label, icon] (name)}
      <button
        class="item"
        class:active={v === name}
        aria-current={v === name ? "page" : undefined}
        title={label}
        onclick={() => go(name)}
      >
        <span class="ico">
          <Icon name={icon} size={16} stroke={1.75} />
          {#if name === "session"}<span class="live"></span>{/if}
          {#if name === "mistakes" && store.mistakes.length}<span class="count">{store.mistakes.length}</span>{/if}
        </span>
        {label}
      </button>
    {/each}
    <button
      class="item settings"
      title="Claude Tutor settings"
      aria-label="Claude Tutor settings"
      onclick={() => api.openSettings()}
    >
      <Icon name="settings" size={16} stroke={1.75} /><span class="settings-label">Settings</span>
    </button>
  </nav>
  {#if store.indexing}
    <div class="chip" role="status" title="Clawd is reading: {store.indexing.current}">
      <Ring value={store.indexing.done / store.indexing.total} size={15} width={2.5} />
      <span>Reading {store.indexing.done + 1}/{store.indexing.total}</span>
    </div>
  {:else if store.indexError}
    <button class="chip bad" title={store.indexError} onclick={() => store.retryIndexing()}>
      <Icon name="alert" size={14} /><span>Couldn't read a note · Retry</span>
    </button>
  {/if}
</div>

<style>
  .rail {
    flex: none;
    width: 168px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 8px;
    border-right: 1px solid var(--border);
    overflow-y: auto;
  }
  .tabs {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    gap: 2px;
  }
  .rail .settings {
    align-self: flex-start;
    margin-top: auto;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 5px;
    font-weight: 550;
    font-size: 13px;
    color: var(--text-2);
    text-align: left;
    white-space: nowrap;
  }
  .item:hover {
    color: var(--text);
    background: var(--surface-2);
  }
  .item.active {
    background: var(--surface-2);
    color: var(--text);
    box-shadow: inset 2px 0 0 var(--accent);
  }
  .item:focus-visible {
    outline-offset: -2px;
  }
  .ico {
    position: relative;
    display: flex;
    flex: none;
  }
  .count {
    position: absolute;
    top: -3px;
    left: 10px;
    min-width: 13px;
    background: var(--bad);
    color: var(--accent-text);
    font-size: 9px;
    font-weight: 700;
    line-height: 13px;
    padding: 0 3px;
    border-radius: 99px;
    text-align: center;
  }
  .live {
    position: absolute;
    top: -2px;
    right: -3px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--accent);
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    color: var(--text-2);
    padding: 5px 10px;
    border-radius: 5px;
    background: var(--surface-2);
    text-align: left;
  }
  .chip.bad {
    color: var(--bad);
    background: var(--bad-soft);
  }
  @container (max-width: 560px) {
    .rail {
      width: auto;
      gap: 4px;
      padding: 0;
      border-right: 0;
      border-bottom: 1px solid var(--border);
      overflow: visible;
    }
    .tabs {
      flex-flow: row nowrap;
      padding-inline: 2px;
      overflow-x: auto;
      scrollbar-width: thin;
    }
    .settings-label {
      display: none;
    }
    .rail .settings {
      flex: 0 0 30px;
      align-self: stretch;
      margin: 0;
    }
    .item {
      flex: 1 0 auto;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-height: 42px;
      padding: 5px 3px;
      border-radius: 0;
      font-size: 11px;
      line-height: 1.25;
    }
    .item.active {
      background: transparent;
      box-shadow: inset 0 -2px 0 var(--accent);
    }
    .chip {
      margin: 0 6px 4px;
    }
  }
</style>
