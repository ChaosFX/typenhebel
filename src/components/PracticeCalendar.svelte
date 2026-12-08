<script lang="ts">
  // Übungstage (SPEC Phase 6): ruhiger Kalender der letzten Monate, Tage in Folge und Tagesziel
  import { DEFAULT_GOAL, goalMet, minutes, monthGrid, recentMonths, type PracticeDay } from '../core';
  import { app } from '../app/state.svelte';

  const MONTHS = 3;
  const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const goal = $derived(app.settings.dailyGoal);
  /** Ab dieser Übungszeit ist ein Tag voll eingefärbt: das Tagesziel bzw. ohne Ziel 15 Minuten */
  const full = $derived((goal || DEFAULT_GOAL) * 60_000);
  const months = $derived(
    recentMonths(app.today, MONTHS).map(([y, m]) => ({
      key: `${y}-${m}`,
      name: new Date(y, m, 1).toLocaleDateString('de-AT', { month: 'long', year: 'numeric' }),
      weeks: monthGrid(y, m),
    })),
  );
  const goalDays = $derived([...app.days.values()].filter((d) => goalMet(d.ms, goal)).length);

  const longDay = (day: string): string => {
    const [y, m, d] = day.split('-').map(Number) as [number, number, number];
    return new Date(y, m - 1, d).toLocaleDateString('de-AT', { weekday: 'short', day: 'numeric', month: 'short' });
  };
  const time = (ms: number): string => (ms < 60_000 ? 'unter 1 Min' : `${minutes(ms)} Min`);
  function title(day: string, p: PracticeDay | undefined): string {
    if (!p) return `${longDay(day)}: nicht geübt`;
    const n = `${p.sessions} ${p.sessions === 1 ? 'Abschnitt' : 'Abschnitte'}`;
    return `${longDay(day)}: ${time(p.ms)}, ${n}${goalMet(p.ms, goal) ? ', Tagesziel erreicht' : ''}`;
  }
</script>

<h3 class="deep-h first">
  Übungstage{#if app.days.size}{' '}<span class="note"
      >· {app.days.size} insgesamt{#if app.streak.longest > 1}, längste Folge {app.streak.longest} Tage{/if}</span
    >{/if}
</h3>
{#if app.days.size}
  <p class="small cal-sum" id="calSummary">
    {#if app.streak.current > 1}
      <b>{app.streak.current} Tage in Folge</b>{app.streak.today ? '.' : ', heute noch nicht geübt.'}
    {:else if app.streak.today}
      Heute geübt.
    {:else}
      Heute noch nicht geübt.
    {/if}
    {#if goal > 0}
      Tagesziel {goal} Minuten: heute {minutes(app.todayMs)} Min, erreicht an {goalDays}
      {goalDays === 1 ? 'Tag' : 'Tagen'}.
    {:else}
      Ein Tagesziel kannst du in den Einstellungen setzen.
    {/if}
  </p>
  <div class="cal" id="calendar">
    {#each months as mo (mo.key)}
      <table class="cal-month">
        <caption>{mo.name}</caption>
        <thead>
          <tr
            >{#each WEEKDAYS as w (w)}<th scope="col" abbr={w}>{w}</th>{/each}</tr
          >
        </thead>
        <tbody>
          {#each mo.weeks as week, i (i)}
            <tr>
              {#each week as day, j (j)}
                {#if day}
                  {@const p = app.days.get(day)}
                  <td
                    class:on={!!p}
                    class:met={!!p && goalMet(p.ms, goal)}
                    class:today={day === app.today}
                    class:future={day > app.today}
                    style:--amt={p ? Math.max(0.25, Math.min(1, p.ms / full)) : 0}
                    title={day > app.today ? null : title(day, p)}
                    ><span aria-hidden="true">{Number(day.slice(8))}</span><span class="sr"
                      >{day > app.today ? longDay(day) : title(day, p)}</span
                    ></td
                  >
                {:else}
                  <td class="pad"></td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/each}
  </div>
  <p class="small cal-legend">
    Je kräftiger ein Tag, desto länger hast du geübt{#if goal > 0}; ein Ring heißt: Tagesziel erreicht{/if}.
  </p>
{:else}
  <p class="empty">Nach dem ersten Abschnitt erscheint hier dein Übungskalender.</p>
{/if}
