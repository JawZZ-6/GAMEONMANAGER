import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { JsonStore } from '../server/store';
import { Auth } from '../server/auth';
import { createApp } from '../server/app';
import { rulesFor } from '../server/secret-rules';
import { applyCodChanges, codChangesSchema, codSchema } from '../shared/cod';

const origin='http://localhost';const password='test-password-12345';
const dirs:string[]=[];const stores:JsonStore[]=[];
afterEach(async()=>{for(const s of stores.splice(0))await s.close();for(const d of dirs.splice(0))await rm(d,{recursive:true,force:true});});
async function fixture(){const dir=await mkdtemp(join(tmpdir(),'gameon-mh-'));dirs.push(dir);const store=await JsonStore.open(dir);stores.push(store);const auth=new Auth(dir);await auth.setup(password);return {store,app:createApp({store,auth,origin})};}
type Tile={id:string;title:string;locked?:boolean;sections:{items:string[]}[]};

describe('Mayhem lobbies on the server',()=>{
  it('adds, changes and deletes a lobby, and deleting it drops its result',()=>{
    const cod=codSchema.parse({});
    applyCodChanges(cod,[{op:'mayhem',id:'MH-01',names:['Ann','Ben','Cal']},{op:'result',id:'MH-01',value:{pl:{Ann:1,Ben:2,Cal:3},k:{Ann:9}}}]);
    expect(cod.mh).toEqual({'MH-01':['Ann','Ben','Cal']});
    applyCodChanges(cod,[{op:'mayhem',id:'MH-01',names:null}]);
    expect(cod.mh).toEqual({});expect(cod.r).toEqual({});
  });
  it('only accepts lobbies of 2 to 8 different players under an MH id',()=>{
    const ok=(id:string,names:string[])=>codChangesSchema.safeParse({changes:[{op:'mayhem',id,names}]}).success;
    expect(ok('MH-01',['A','B'])).toBe(true);
    expect(ok('MH-12',['A','B','C','D','E','F','G','H'])).toBe(true);
    expect(ok('MH-01',['A'])).toBe(false);
    expect(ok('MH-01',['A','B','C','D','E','F','G','H','I'])).toBe(false);
    expect(ok('MH-01',['A','A'])).toBe(false);
    expect(ok('CODF-01',['A','B'])).toBe(false);
  });
  it('lets only organisers save a lobby, and everyone read it',async()=>{
    const {app}=await fixture();
    const change={changes:[{op:'mayhem',id:'MH-01',names:['Ann','Ben']}]};
    await request(app).post('/api/cod').set('Origin',origin).send(change).expect(401);
    const agent=request.agent(app);await agent.post('/api/login').set('Origin',origin).send({password}).expect(200);
    await agent.post('/api/cod').set('Origin',origin).send(change).expect(200);
    expect((await request(app).get('/api/cod').expect(200)).body.mh).toEqual({'MH-01':['Ann','Ben']});
  });
});

describe('Rules for secret events',()=>{
  it('keeps Champion of Champions locked until it is revealed',async()=>{
    const {app,store}=await fixture();
    const before=(await request(app).get('/api/rules').expect(200)).body as {tiles:Tile[]};
    const coc=before.tiles.find(t=>t.id==='cod-coc')!;
    expect(coc).toMatchObject({locked:true,title:'Classified · Event 02'});expect(coc.sections).toEqual([]);
    expect(JSON.stringify(before)).not.toMatch(/Champion of Champions|No teaming/);
    const agent=request.agent(app);await agent.post('/api/login').set('Origin',origin).send({password}).expect(200);
    await agent.post('/api/cod').set('Origin',origin).send({changes:[{op:'reveal',key:'e2',on:true}]}).expect(200);
    const after=(await request(app).get('/api/rules').expect(200)).body as {tiles:Tile[]};
    expect(after.tiles.find(t=>t.id==='cod-coc')).toMatchObject({title:'Champion of Champions'});
    expect(after.tiles.map(t=>t.id)).toEqual(before.tiles.map(t=>t.id));
    expect(store.read().cod.reveal.e2).toBe(true);
  });
  it('has rules for every remaining event and for Mayhem',()=>{
    const ids=rulesFor({e2:true}).tiles.map(t=>t.id);
    expect(ids).toEqual(expect.arrayContaining(['cod-challenger','cod-showdown','cod-finals','cod-coc','cod-mayhem']));
    expect(rulesFor({e2:true}).tiles.every(t=>t.sections.length>0&&t.sections.every(s=>s.items.length>0))).toBe(true);
    const mayhem=JSON.stringify(rulesFor().tiles.find(t=>t.id==='cod-mayhem'));
    expect(mayhem).toContain('LKR 50 a game');expect(mayhem).toContain('get your LKR 50 back');expect(mayhem).toContain('no medals');
    // Mayhem is public, so it must not give the secret event away.
    expect(mayhem).not.toMatch(/Champion/);
  });
});

// The live page: Mayhem tab, lobbies, kill counter and Rules pop-ups.
type Win = {eval(code:string):unknown; close():void; document:Document; location:Location};
const { JSDOM } = createRequire(import.meta.url)('jsdom') as {JSDOM:new (html:string, options:object) => {window:Win}};
const page = readFileSync(new URL('../server/live/cod.html', import.meta.url), 'utf8');
const NOV27 = JSON.parse(readFileSync(new URL('./fixtures/cod-results-2026-11-27.json', import.meta.url), 'utf8')) as {r:object};
function load(cod:object, edit = false){
  const html = page.replace('<!--COD-BOOT-->', `<script>window.COD_BOOT=${JSON.stringify({cod, rules:rulesFor((cod as {reveal?:object}).reveal), edit})};</script>`);
  const dom = new JSDOM(html, {runScripts:'dangerously', pretendToBeVisual:true, url:'http://localhost/live', beforeParse(w:object){
    Object.assign(w, {fetch:() => new Promise(() => {}), matchMedia:() => ({matches:false, addEventListener(){}, addListener(){}}), scrollTo(){}});
  }});
  const w = dom.window, run = <T>(code:string) => w.eval(code) as T;
  const go = (hash:string) => { w.location.hash = hash; run('render()'); return w.document.getElementById('app')!.textContent!.replace(/\s+/g, ' '); };
  return {w, run, go, close:() => w.close()};
}
const lobbies = {'MH-01':['Ann Perera', 'Ben Silva', 'Cal Dias'], 'MH-02':['Ann Perera', 'Dee Fern']};
const results = {'MH-01':{pl:{'Ann Perera':1, 'Ben Silva':2, 'Cal Dias':0}, k:{'Ann Perera':12, 'Ben Silva':5}}};

describe('Mayhem on /live',()=>{
  it('adds a Mayhem tab and an empty page that says how to get in',()=>{
    const p = load({...NOV27, reveal:{duel:true}});
    expect(p.run<string[][]>('TABS').map(t => t[1])).toContain('#/mayhem');
    const txt = p.go('#/mayhem');
    expect(txt).toContain('No lobbies yet');expect(txt).toContain('LKR 50');expect(txt).toMatch(/(^|[^0-9])0 ?Mayhem kills tonight/);
    p.close();
  });
  it('lists lobbies up next and played, and counts kills with no table or crown',()=>{
    const p = load({...NOV27, reveal:{duel:true}, mh:lobbies, r:{...NOV27.r, ...results}});
    const txt = p.go('#/mayhem');
    expect(txt).toMatch(/Up next.*MH-02.*Played.*MH-01/);
    expect(txt).toMatch(/17 ?Mayhem kills tonight/);expect(txt).toContain('Ann Perera12 kills');
    expect(txt).toContain('1st · 12 kills');expect(txt).not.toMatch(/pts|Crowned|champion/i);
    p.close();
  });
  it('puts Mayhem after the finals on the overview without counting it as a final',()=>{
    const p = load({...NOV27, reveal:{}, mh:lobbies, r:{...NOV27.r, ...results}});
    const txt = p.go('#/');
    expect(txt).toContain('After the finals');expect(txt).toContain('17 kills so far · top fragger Ann');
    expect(p.run<number>(`document.querySelectorAll('.ftile').length`)).toBe(4);
    p.close();
  });
  it('lets organisers add a lobby and saves it as one Mayhem change',()=>{
    const p = load({...NOV27, reveal:{duel:true}}, true);
    p.go('#/mayhem');
    p.run(`document.querySelector('[data-act="mh-new"]').click()`);
    p.run(`document.getElementById('mh-p0').value = 'Ann Perera'; document.getElementById('mh-p1').value = '  Ben   Silva ';`);
    p.run(`[...document.querySelectorAll('#modal .btn.primary')].pop().click()`);
    expect(p.run('S.mh')).toEqual({'MH-01':['Ann Perera', 'Ben Silva']});
    expect(p.run('pending()')).toEqual([{op:'mayhem', id:'MH-01', names:['Ann Perera', 'Ben Silva']}]);
    p.close();
  });
  it('keeps the lobby form open when it has fewer than 2 players',()=>{
    const p = load({...NOV27, reveal:{duel:true}}, true);
    p.go('#/mayhem');
    p.run(`document.querySelector('[data-act="mh-new"]').click()`);
    p.run(`document.getElementById('mh-p0').value = 'Ann Perera';`);
    p.run(`[...document.querySelectorAll('#modal .btn.primary')].pop().click()`);
    expect(p.run('S.mh')).toEqual({});expect(p.run<boolean>(`!!document.getElementById('mh-p0')`)).toBe(true);
    p.close();
  });
});

describe('Rules pop-ups on /live',()=>{
  const open = (p:ReturnType<typeof load>, sel:string) => { p.run(`document.querySelector('${sel}').click()`); return p.w.document.getElementById('modal')!.textContent!.replace(/\s+/g, ' '); };
  it('opens each page’s own rules',()=>{
    const p = load({...NOV27, reveal:{duel:true}});
    p.go('#/mayhem');expect(open(p, '[data-act="rulespop"]')).toContain('LKR 50 a game, paid to an organiser');
    p.go('#/ffa');expect(open(p, '[data-act="rulespop"]')).toMatch(/Grand Finals.*FFA Grand Final.*Free-for-all league/);
    p.go('#/2v2');expect(open(p, '[data-act="rulespop"]')).toMatch(/2v2 Grand Final.*2v2 league/);
    p.go('#/challenger');expect(open(p, '[data-act="rulespop"]')).toMatch(/Challenger FFA.*The Showdown/);
    p.go('#/classified');expect(open(p, '[data-act="rulespop"]')).toContain('Be in the Paradise Room by 11:45 AM');
    p.close();
  });
  it('shows Champion of Champions rules only once it is revealed',()=>{
    const hidden = load({...NOV27, reveal:{duel:true}});
    hidden.go('#/classified');
    expect(hidden.run<number>(`document.querySelectorAll('[data-r="cod-coc"]').length`)).toBe(0);
    expect(hidden.w.document.documentElement.outerHTML).not.toContain('No teaming');
    hidden.close();
    const shown = load({...NOV27, reveal:{duel:true, e2:true}});
    shown.go('#/classified');
    expect(open(shown, '[data-r="cod-coc"]')).toContain('No truces, no handing your partner kills');
    shown.close();
  });
});
