import { z } from 'zod';

// COD Showdown results for the live scorecard at /live. The roster and schedule live in the page itself;
// the server only keeps what organisers enter, so shapes are bounded rather than checked against the roster.
const matchId = z.string().regex(/^[A-Z0-9-]{1,20}$/, 'Unknown match');
const player = z.string().trim().min(1).max(120);
const score = z.number().int().min(0).max(9999);
const bounded = <T extends z.ZodTypeAny>(value:T, max:number) => z.record(player, value).refine(r => Object.keys(r).length <= max, `At most ${max} entries`);
const ffaResult = z.object({pl:bounded(z.number().int().min(0).max(16), 16).default({}), k:bounded(score, 16).default({})}).strict();
const pair = z.tuple([score.nullable(), score.nullable()]);
// s is each team's score. The 2v2 Grand Final is two 15-minute halves with a side switch: h holds each half's
// scores (s is then their sum), and d is the team that won the sudden-death decider when the totals are level.
const t2Result = z.object({s:pair, h:z.tuple([pair, pair]).optional(), d:z.union([z.literal(0), z.literal(1)]).optional()}).strict();
const forfeit = z.object({ff:z.union([z.literal(0), z.literal(1)])}).strict();
export const codResultSchema = z.union([forfeit, t2Result, ffaResult]);
const finalists = z.array(player).min(1).max(16);
const points = z.number().int().min(0).max(99);
const mayhemId = z.string().regex(/^MH-\d{2,3}$/, 'Unknown Mayhem lobby');
const mayhemLobby = z.array(player).min(2).max(8).refine(p => new Set(p).size === p.length, 'A player can only be in a lobby once');
// Classified events stay hidden on the scorecard until organisers reveal them.
const revealKey = z.enum(['duel', 'e2']);
export const codRevealSchema = z.object({duel:z.boolean(), e2:z.boolean()}).partial().strict();
export const codRulesSchema = z.object({place:z.array(points).length(4), kill:points, ffaAdv:z.number().int().min(2).max(16), win:points, draw:points, loss:points}).partial().strict();
export const codSchema = z.object({
  r:z.record(matchId, codResultSchema).refine(r => Object.keys(r).length <= 200, 'Too many matches').default({}),
  // ch is the locked Showdown line-up: FFA leaderboard #4 and #5 and the Challenger #1 and #2.
  fin:z.object({ffa:finalists, t2:finalists, ch:finalists}).partial().strict().default({}),
  rules:codRulesSchema.default({}),
  reveal:codRevealSchema.default({}),
  // Mayhem: the open, just-for-fun free-for-all after the finals. Organisers add each lobby by hand (MH-01, MH-02…),
  // 2 to 8 players; its places and kills go in r like any other lobby.
  mh:z.record(mayhemId, mayhemLobby).refine(r => Object.keys(r).length <= 80, 'Too many Mayhem lobbies').default({}),
});
export type CodState = z.infer<typeof codSchema>;

const change = z.discriminatedUnion('op', [
  z.object({op:z.literal('result'), id:matchId, value:codResultSchema.nullable()}),
  z.object({op:z.literal('finalists'), ev:z.enum(['ffa', 't2', 'ch']), names:finalists.nullable()}),
  z.object({op:z.literal('rules'), rules:codRulesSchema}),
  z.object({op:z.literal('reveal'), key:revealKey, on:z.boolean()}),
  z.object({op:z.literal('mayhem'), id:mayhemId, names:mayhemLobby.nullable()}),
]);
export const codChangesSchema = z.object({changes:z.array(change).min(1).max(200)}).strict();
export type CodChange = z.infer<typeof change>;

// Each change touches one match, one final line-up, the rules, one reveal or one Mayhem lobby, so organisers scoring different
// matches at the same time never overwrite each other.
export function applyCodChanges(cod:CodState, changes:CodChange[]){
  for (const c of changes){
    if (c.op === 'result'){ if (c.value) cod.r[c.id] = c.value; else delete cod.r[c.id]; }
    else if (c.op === 'finalists'){ if (c.names) cod.fin[c.ev] = c.names; else delete cod.fin[c.ev]; }
    else if (c.op === 'reveal') cod.reveal[c.key] = c.on;
    else if (c.op === 'mayhem'){ if (c.names) cod.mh[c.id] = c.names; else { delete cod.mh[c.id]; delete cod.r[c.id]; } }
    else cod.rules = c.rules;
  }
}
