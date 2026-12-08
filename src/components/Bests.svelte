<script lang="ts">
  // Persönliche Bestwerte (SPEC Phase 6): insgesamt und im aktuellen Buch
  import { BEST_METRICS, BEST_NAMES, bestsOf, formatBest, type BestEntry } from '../core';
  import { app, TRAINING_ID } from '../app/state.svelte';

  const all = $derived(bestsOf(app.sessions));
  const book = $derived(app.book);
  const inBook = $derived(bestsOf(app.sessions, book.id));
  /** Buchspalte nur, wenn sie etwas anderes zeigt als die Gesamtwerte */
  const showBook = $derived(BEST_METRICS.some((m) => inBook[m] && inBook[m].sessionId !== all[m]?.sessionId));
  const bookName = $derived(book.id === TRAINING_ID ? 'Training' : book.title);
  const day = (e: BestEntry): string =>
    new Date(e.date).toLocaleDateString('de-AT', { day: 'numeric', month: 'short', year: 'numeric' });
</script>

{#if all.wpm}
  <h3 class="deep-h">Bestwerte</h3>
  <table class="bests-table" id="profBests">
    <thead>
      <tr
        ><th>Kennzahl</th><th>Insgesamt</th>{#if showBook}<th>{bookName}</th>{/if}</tr
      >
    </thead>
    <tbody>
      {#each BEST_METRICS as m (m)}
        {@const a = all[m]}
        {@const b = inBook[m]}
        {#if a}
          <tr>
            <td>{BEST_NAMES[m]}</td>
            <td>
              <b>{formatBest(m, a.value)}</b>
              <span class="when">{a.bookId === TRAINING_ID ? 'Training' : a.bookTitle} · {day(a)}</span>
            </td>
            {#if showBook}
              <td>
                {#if b}<b>{formatBest(m, b.value)}</b><span class="when">{day(b)}</span>{:else}–{/if}
              </td>
            {/if}
          </tr>
        {/if}
      {/each}
    </tbody>
  </table>
  <p class="small">Abschnitte unter 100 Zeichen zählen nicht.</p>
{/if}
