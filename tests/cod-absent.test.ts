import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { rulesFor } from '../server/secret-rules';

// Malith Silva (FFA #3) is absent on Game Night. Every seat moves down the FFA leaderboard: Harin (#4) takes
// the third Grand Final seat, and Aqeela (#5) and Andrew (#6) play The Showdown with the Challenger #1 and #2.
type Win = {eval(code:string):unknown; close():void; document:Document; location:Location};
const { JSDOM } = createRequire(import.meta.url)('jsdom') as {JSDOM:new (html:string, options:object) => {window:Win}};
const page = readFileSync(new URL('../server/live/cod.html', import.meta.url), 'utf8');
// 27 Nov: the FFA and Challenger leagues are complete.
const NOV27 = JSON.parse(readFileSync(new URL('./fixtures/cod-results-2026-11-27.json', import.meta.url), 'utf8')) as {r:object};
function load(reveal:object){
  const cod = {...NOV27, reveal};
  const html = page.replace('<!--COD-BOOT-->', `<script>window.COD_BOOT=${JSON.stringify({cod, rules:rulesFor(), edit:false})};</script>`);
  const dom = new JSDOM(html, {runScripts:'dangerously', pretendToBeVisual:true, url:'http://localhost/live', beforeParse(w:object){
    Object.assign(w, {fetch:() => new Promise(() => {}), matchMedia:() => ({matches:false, addEventListener(){}, addListener(){}}), scrollTo(){}});
  }});
  const w = dom.window, run = <T>(code:string) => w.eval(code) as T;
  const go = (hash:string) => { w.location.hash = hash; run('render()'); return w.document.getElementById('app')!.textContent!.replace(/\s+/g, ' '); };
  return {run, go, close:() => w.close()};
}
const NOTE = 'Malith Silva (FFA #3) is absent';

describe('Malith Silva out of the finals', () => {
  it('moves every FFA seat down one: Harin to the Grand Final, Aqeela and Andrew to The Showdown', () => {
    const p = load({duel:true});
    expect(p.run<string[]>('table("ffa").rows.slice(0, 6).map(r => r.n)')).toEqual(['Jawahar Jegathananthan', 'Viraj Madhusanka', 'Malith Silva', 'Harin Goonathilake', 'Aqeela Raban', 'Andrew Saliheen']);
    expect(p.run('finalists("ffa").names')).toEqual(['Jawahar Jegathananthan', 'Viraj Madhusanka', 'Harin Goonathilake']);
    expect(p.run('finalists("ch").names')).toEqual(['Aqeela Raban', 'Andrew Saliheen', 'Tharindu Nuwan', 'Pasindu Herath']);
    expect(p.run('sdSeats().map(o => o.lab)')).toEqual(['FFA leaderboard #5', 'FFA leaderboard #6', 'Challenger #1', 'Challenger #2']);
    expect(p.run('sdFFA()')).toBe('#5 and #6');
    p.close();
  });

  it('keeps Malith on the leaderboard, greyed out and tagged Absent, with Harin marked for the final', () => {
    const p = load({duel:true});
    p.run('UI.lg.ffa = true'); p.go('#/ffa'); // open the folded league
    const rows = p.run<{n:string; cls:string}[]>(`[...document.querySelectorAll('.league tbody tr')].slice(0, 6).map(tr => ({n:tr.querySelector('.tn').textContent, cls:tr.className}))`);
    expect(rows[2]).toMatchObject({n:'Malith Silva'});
    expect(rows[2].cls).toContain('out');expect(rows[2].cls).not.toContain('adv');
    expect(rows[3].cls).toContain('adv'); // Harin
    expect(rows[5].cls).toContain('adv'); // Andrew, for his Showdown seat
    p.close();
  });

  it('tells everyone on the overview, the FFA Grand Final and the Showdown dossier', () => {
    const p = load({duel:true});
    const home = p.go('#/');
    expect(home).toContain(`Line-up change. ${NOTE}`);
    expect(home).toContain('FFA #5 and #6 vs the Challenger #1 and #2');
    const ffa = p.go('#/ffa');
    expect(ffa).toContain(NOTE);expect(ffa).toMatch(/Harin Goonathilake#4 · 17 pts/);
    const cl = p.go('#/classified');
    expect(cl).toContain('four players after it: FFA leaderboard #5 and #6');
    expect(cl).toMatch(/Aqeela RabanFFA leaderboard #5.*Andrew SaliheenFFA leaderboard #6/);
    expect(cl).toContain(NOTE);
    p.close();
  });

  it('says nothing about The Showdown while it is still secret', () => {
    const p = load({});
    expect(p.go('#/')).not.toContain(NOTE);
    expect(p.go('#/ffa')).not.toMatch(/showdown/i);
    p.close();
  });

  it('is covered by the rules', () => {
    const t = JSON.stringify(rulesFor().tiles);
    expect(t).toContain('if a top-3 finalist is out, every seat moves down the leaderboard');
    expect(t).toContain('#4 takes the Grand Final seat, and #5 and #6 play The Showdown');
  });
});
