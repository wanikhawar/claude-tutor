<script lang="ts">
  import { store, isNew } from "../lib/store.svelte";
  import { masteryColor, relativeDue } from "../lib/util";
  import Clawd from "./Clawd.svelte";
  import Icon from "./Icon.svelte";
  import Ring from "./Ring.svelte";
  import Markdown from "./Markdown.svelte";
  import NoteSelection from "./NoteSelection.svelte";

  const due = $derived(store.dueConcepts());
  const next = $derived(due[0]);
  const plan = $derived(store.studyPlan());
  const firstStep = $derived(plan[0]);
  const featured = $derived(next ?? (firstStep?.kind === "explain" ? store.concept(firstStep.conceptId) : undefined));
  const explanations = $derived(plan.filter((step) => step.kind === "explain").length);
  const questions = $derived(plan.reduce((total, step) => total + (step.kind === "quiz" ? step.count : 0), 0));
  const minutes = $derived(explanations * 4 + questions);
  const summary = $derived(
    [
      explanations && `${explanations} ${explanations === 1 ? "explanation" : "explanations"}`,
      questions && `${questions} quiz ${questions === 1 ? "question" : "questions"}`,
    ]
      .filter(Boolean)
      .join(" · "),
  );
  const mastered = $derived(store.concepts.filter((concept) => concept.mastery >= 0.8).length);
  const ready = $derived(store.concepts.length > 0);
  const activity = $derived(store.snap?.activity ?? []);
  const peak = $derived(Math.max(1, ...activity));
  const streak = $derived(store.snap?.streak ?? 0);
  const provider = $derived(store.snap?.provider === "codex" ? "Codex" : "Claude");
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function dayName(index: number) {
    if (index === activity.length - 1) return "Today";
    const date = new Date();
    date.setDate(date.getDate() - (activity.length - 1 - index));
    return days[date.getDay()];
  }

  let root = $state<HTMLDivElement>();
  $effect(() => {
    if (!ready || !root) return;
    const { activeElement, body } = root.ownerDocument;
    if (!activeElement || activeElement === body) root.focus({ preventScroll: true });
  });

  function onKey(event: KeyboardEvent) {
    if (!ready || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
      return;
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, select, [contenteditable]")) return;

    switch (event.key.toLowerCase()) {
      case "enter":
        if (!plan.length || (target instanceof Element && target.closest("button, a[href], summary, [role=button]")))
          return;
        store.startStudy();
        break;
      case "q":
        store.quickQuiz();
        break;
      case "e":
        store.pickConcept();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  const pokes = [
    "Hey! These glasses aren't cheap.",
    "*pushes glasses up* Where were we?",
    "If you can't explain it simply, you don't understand it yet. Feynman said so.",
    "Psst: confident-but-wrong answers are gold. They show us where to dig.",
    "Poke me again and I'm giving you a pop quiz.",
  ];
  let pokeCount = 0;
  const initialLine = store.lineId;
  function poke() {
    const index = pokeCount++ % pokes.length;
    store.say(index === pokes.length - 1 ? "confused" : "proud", pokes[index]);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="page" tabindex="-1" bind:this={root} onkeydown={onKey}>
  {#if ready || store.indexing}
    <header class="hero">
      <div class="heading">
        <h1>Today</h1>
        <Clawd mood={store.liveMood} size={30} onpoke={poke} />
      </div>
      {#if !store.indexing}
        {#if store.lineId !== initialLine}
          <p class="caption" role="status">{store.line}</p>
        {:else if ready}
          <p class="caption">{next ? "Ready to review" : "All caught up"}</p>
        {/if}
      {/if}
    </header>
  {/if}

  {#if store.indexing}
    {@const progress = store.indexing}
    <section class="notice">
      <div role="status">
        <h2>Clawd is reading your notes</h2>
        <p class="caption">{progress.done + 1} of {progress.total} · {progress.current}</p>
        <progress aria-label="Notes read" value={progress.done} max={progress.total}></progress>
      </div>
    </section>
  {/if}
  {#if store.confirmCount}
    <section class="notice">
      <div>
        <h2>Re-read {store.confirmCount} edited notes?</h2>
        <p class="caption">
          This uses at least {store.confirmCount}
          {provider} requests. You can re-read notes individually in Library.
        </p>
      </div>
      <div class="confirm-actions">
        <button class="btn ghost" onclick={() => store.confirmBulk(false)}>Not now</button>
        <button class="btn primary" onclick={() => store.confirmBulk(true)}>Re-read them</button>
      </div>
    </section>
  {/if}

  {#if ready}
    <section class="session">
      <header>
        <h2>{next ? "Up next" : "Review ahead"}</h2>
        {#if plan.length}<span class="caption">About {minutes} min</span>{/if}
      </header>
      {#if featured}
        {@const note = store.noteTitle(featured.note_path)}
        <button class="feature" onclick={() => store.startExplain(featured.id)}>
          <span class="topic">
            <b><Markdown md={featured.name} inline /></b>
            <span class="details caption">
              <span class="note" title={note}>{note}</span>
              {#if next}<span class="due-label">· {isNew(next) ? "New" : "Due now"}</span>{/if}
            </span>
          </span>
          <Icon name="right" size={14} />
        </button>
      {/if}
      {#if plan.length}
        <p class="summary caption">{summary}</p>
        <button class="btn primary start" aria-keyshortcuts="Enter" onclick={() => store.startStudy()}>
          Start studying <kbd aria-hidden="true">Enter</kbd>
        </button>
      {:else}
        <p class="summary caption">No study session planned.</p>
        <button class="btn primary" onclick={() => (store.view = { name: "teach" })}>Learn something new</button>
      {/if}
    </section>

    <div class="quick" role="group" aria-label="Quick actions">
      <button class="quick-action" aria-keyshortcuts="Q" onclick={() => store.quickQuiz()}>
        <Icon name="zap" size={15} />Quick quiz <kbd aria-hidden="true">Q</kbd>
      </button>
      <button class="quick-action" aria-keyshortcuts="E" onclick={() => store.pickConcept()}>
        <Icon name="book" size={15} />Explain a concept <kbd aria-hidden="true">E</kbd>
      </button>
      <button class="quick-action" disabled={!store.mistakes.length} onclick={() => store.mistakesQuiz()}>
        <Icon name="retry" size={15} />Fix my mistakes
        <span class="quick-end caption">{store.mistakes.length || "None yet"}</span>
      </button>
    </div>

    <section class="stats" aria-label="Study statistics">
      <div><b>{due.length}</b><span>due</span></div>
      <div><b>{mastered}</b><span>solid</span></div>
      <div><b>{store.concepts.length}</b><span>concepts</span></div>
      <div title="Days in a row with at least one review">
        <b class:streak={streak > 0}>{streak}</b><span>day streak</span>
      </div>
      {#if activity.some(Boolean)}
        <div
          class="week"
          role="img"
          aria-label="Reviews over the last 7 days: {activity
            .map((count, index) => `${dayName(index)} ${count}`)
            .join(', ')}"
        >
          {#each activity as count, index}
            <span
              class="day"
              class:today={index === activity.length - 1}
              title="{dayName(index)}: {count} {count === 1 ? 'review' : 'reviews'}"
            >
              <span class="fill" style:height="{count ? Math.max(12, (count / peak) * 100) : 0}%"></span>
            </span>
          {/each}
          <span class="week-label">7 days</span>
        </div>
      {/if}
    </section>

    {#if due.length > 1}
      <section class="more">
        <h2>Next reviews</h2>
        {#each due.slice(1, 8) as concept (concept.id)}
          {@const note = store.noteTitle(concept.note_path)}
          <button class="row" onclick={() => store.startExplain(concept.id)}>
            <Ring value={concept.mastery} size={16} width={2} color={masteryColor(concept)} empty={isNew(concept)} />
            <span class="topic">
              <b><Markdown md={concept.name} inline /></b>
              <span class="note caption" title={note}>{note}</span>
            </span>
            <span class="due-label caption">{isNew(concept) ? "New" : relativeDue(concept)}</span>
          </button>
        {/each}
      </section>
    {/if}
  {/if}

  {#if store.unread.length && !store.indexing}
    {#if ready}
      <details class="unread">
        <summary>Unread notes <span class="caption">{store.unread.length}</span></summary>
        <NoteSelection />
      </details>
    {:else}
      <NoteSelection first />
    {/if}
  {:else if !ready && !store.indexing}
    <section class="notice empty">
      <div>
        <h2>No concepts to review yet</h2>
        <p class="caption">Open Library to check your sources or add a note to study.</p>
      </div>
      <button class="btn" onclick={() => (store.view = { name: "library" })}>Open Library</button>
    </section>
  {/if}
</div>

<style>
  .page {
    width: 100%;
    max-width: 620px;
    margin: 0 auto;
    padding: 18px clamp(14px, 6cqi, 26px) 28px;
    display: grid;
    gap: 16px;
    font-size: 13px;
    line-height: 1.45;
  }
  .page:focus {
    outline: none;
  }
  .heading,
  .session header,
  .details {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .heading h1 {
    font-size: 24px;
    line-height: 1.15;
    letter-spacing: -0.025em;
  }
  .caption {
    color: var(--text-2);
    font-size: 12px;
  }
  .hero p {
    margin-top: 3px;
    overflow-wrap: anywhere;
  }

  .session {
    min-width: 0;
    padding: 12px 0 14px;
    border-top: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
    border-bottom: 1px solid var(--border);
  }
  .session header {
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 8px;
    margin-bottom: 6px;
  }
  .session h2 {
    color: var(--accent);
    font-size: 11px;
    letter-spacing: 0.075em;
    text-transform: uppercase;
  }
  .session .feature,
  .more .row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 4px 0;
    border-radius: 4px;
    text-align: left;
  }
  .topic {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .topic b {
    font-weight: 600;
  }
  .feature .topic b {
    font-size: 14px;
  }
  .details {
    min-width: 0;
    gap: 5px;
  }
  .note {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .due-label {
    flex: none;
    white-space: nowrap;
  }
  .feature > :global(svg),
  .quick-action > :global(svg) {
    color: var(--text-2);
  }
  .session .summary {
    margin: 6px 0 10px;
  }
  .session .btn {
    position: relative;
    width: 100%;
    height: 36px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 650;
  }
  .session .start {
    padding-inline: 42px;
  }
  .start kbd {
    position: absolute;
    inset-inline-end: 9px;
    border: 0;
    font-size: 11px;
  }

  .quick {
    display: grid;
    gap: 1px;
  }
  .quick .quick-action {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 30px;
    padding: 4px;
    border-radius: 4px;
    text-align: left;
  }
  .quick .quick-action:disabled {
    color: var(--text-2);
  }
  .feature:hover,
  .quick-action:hover:not(:disabled),
  .row:hover {
    background: var(--surface-2);
  }
  .quick kbd,
  .quick-end {
    flex: none;
    margin-inline-start: auto;
  }
  .quick kbd {
    min-width: 18px;
    padding: 1px 4px;
    border-color: var(--border-strong);
    color: var(--text-2);
    font-size: 11px;
    text-align: center;
    opacity: 1;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px 6px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    color: var(--text-2);
    font-size: 11px;
  }
  .stats > div {
    display: grid;
    gap: 2px;
  }
  .stats b {
    color: var(--text);
    font-size: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }
  .stats .streak {
    color: var(--accent);
  }
  .stats .week {
    grid-column: 1 / -1;
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 14px;
  }
  .day {
    display: flex;
    align-items: flex-end;
    width: 6px;
    height: 100%;
    border-radius: 2px;
    background: var(--surface-3);
  }
  .fill {
    width: 100%;
    background: var(--text-2);
    border-radius: 2px;
  }
  .today .fill {
    background: var(--accent);
  }
  .week-label {
    align-self: center;
    margin-inline-start: 4px;
  }

  .unread {
    border-top: 1px solid var(--border);
    padding-top: 12px;
  }
  .unread summary {
    cursor: pointer;
    font-weight: 600;
  }
  .unread summary span {
    margin-left: 4px;
  }
  .unread[open] summary {
    margin-bottom: 8px;
  }
  .more {
    padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .more h2,
  .notice h2 {
    font-size: 13px;
  }
  .more h2 {
    margin-bottom: 4px;
  }
  .more .row {
    padding: 7px 0;
  }
  .more .row + .row {
    border-top: 1px solid var(--border);
  }

  .notice {
    padding: 8px 10px;
    border-inline-start: 2px solid var(--accent);
    overflow-wrap: anywhere;
  }
  .notice p {
    margin-top: 3px;
  }
  progress {
    display: block;
    width: 100%;
    height: 6px;
    margin-top: 8px;
    accent-color: var(--accent);
  }
  .confirm-actions,
  .empty .btn {
    margin-top: 8px;
  }
  .confirm-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
