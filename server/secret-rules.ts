import { ruleTiles, rulesUpdated, type RevealKey, type RuleTile } from '../shared/rules';

// Rules for secret events. This file is only read by the server, so the text reaches a browser only once the
// event is revealed on /live. Until then, /api/rules and the /live page send the locked placeholder from
// shared/rules.ts instead.
const secretRules:Partial<Record<RevealKey,RuleTile>>={
  e2:{id:'cod-coc',title:'Champion of Champions',tag:'PC · 4-way free-for-all · Game Night, after the 2v2 final',format:'The 2v2 champions and the Challenger 2v2 champions split up for two 10-minute free-for-all games. The top scorer is Champion of Champions.',sections:[
    {heading:'Who plays',items:[
      'Both winners of the 2v2 Grand Final and both Challenger 2v2 champions.',
      'Four players, every player for themselves. Your 2v2 partner is your opponent.']},
    {heading:'Match format',items:[
      'Two 10-minute free-for-all games, with the same settings as the league lobbies. Both games are played.',
      'Points for each game: 1st 4, 2nd 3, 3rd 2, 4th 1. A no-show (DNS) scores 0.']},
    {heading:'Winning and ties',items:[
      'The player with the most points after game 2 is crowned Champion of Champions.',
      'Level on points: most game wins, then most kills across both games, then the better finish in game 2.']},
    {heading:'No teaming',items:[
      'No truces, no handing your partner kills and no avoiding each other on purpose.',
      'If the organisers see teaming, they can score the players involved DNS for that game.']},
    {heading:'If a player cannot play',items:[
      'There are no substitutes. A champion who cannot play scores DNS for each game they miss, and the games go ahead with the players who are there.']},
  ]},
};

// The rules everyone may see right now: each secret tile stays a placeholder until its event is revealed.
export function rulesFor(reveal:Partial<Record<RevealKey,boolean>>={}){
  return {updated:rulesUpdated,tiles:ruleTiles.map(t=>t.secret&&reveal[t.secret]&&secretRules[t.secret]?secretRules[t.secret]!:t)};
}
