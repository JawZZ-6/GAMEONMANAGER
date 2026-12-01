// Public rules shown at /live/rules and in the Rules pop-ups on /live. Edit the text here; each entry becomes one
// collapsible tile. A secret event's rules live in server/secret-rules.ts instead, so they never reach a browser
// before the event is revealed: until then its tile here is a locked placeholder.
export type RuleSection={heading:string;items:string[]};
export type RevealKey='duel'|'e2';
export type RuleTile={id:string;title:string;tag:string;format:string;sections:RuleSection[];secret?:RevealKey;locked?:boolean};
export const rulesUpdated='30 November 2026';
export const ruleTiles:RuleTile[]=[
  {id:'general',title:'General rules',tag:'Every game',format:'Applies to every game, tournament and free-play session at GameON.',sections:[
    {heading:'Check-in and timing',items:[
      'Check in at the GameON desk at least 15 minutes before your first match.',
      'Be at your station when your match is called. If you are not there within 10 minutes of the call, you forfeit that match.',
      'Match times can move on the night. Keep an eye on the live board for the latest schedule.']},
    {heading:'Fair play',items:[
      'Play to win, but play fair. Cheats, exploits, macros, modded controllers or outside help mean instant disqualification.',
      'Use the consoles, PCs and settings provided. You may bring your own controller or headset if an organiser checks it first.',
      'Do not touch another player\'s controller, keyboard or settings during a match.']},
    {heading:'Results and disputes',items:[
      'Both players (or both teams) confirm the result with the station organiser before leaving the station.',
      'Raise any problem straight away, before the next match starts. Once the next match begins, the earlier result stands.',
      'If a game crashes or disconnects, call an organiser. Do not restart on your own. Organisers decide whether to replay or continue.',
      'Organisers have the final say on rules, disputes and anything this page does not cover.']},
    {heading:'Conduct',items:[
      'Respect your opponents, spectators, organisers and the equipment. Abuse, harassment or damaging equipment means removal from the event.',
      'Keep food and drinks away from the consoles, PCs and controllers.',
      'This is a charity event. Good games, good people, one good cause.']},
  ]},
  {id:'fc26',title:'FC 26',tag:'Console · 1 vs 1',format:'Two 7-minute halves. A draw goes to 2 minutes of extra time, then penalties.',sections:[
    {heading:'Match format',items:[
      'Half length: 7 minutes (14 minutes of match time).',
      'If the match ends in a draw, play 2 minutes of extra time.',
      'If it is still a draw after extra time, it goes straight to a penalty shootout.']},
    {heading:'Settings',items:[
      'Kick Off, 1 vs 1, default game settings, normal game speed. Organisers set the match up at the station.',
      'Any club or national team may be used. Custom tactics and formations are allowed.',
      'Home and away are decided by a coin toss or by the bracket order.']},
    {heading:'During the match',items:[
      'Pause only when the ball is out of play, or in an emergency. Pausing during an attacking move may be penalised by the organiser.',
      'Substitutions and tactic changes are made during natural stoppages.',
      'If the match disconnects, it is replayed from the score and time it stopped at where possible. Otherwise the organiser decides.']},
  ]},
  {id:'mortal-kombat',title:'Mortal Kombat',tag:'Console · 1 vs 1',format:'Each game is best of 3 rounds. Each set is best of 3 games (first to 2 wins).',sections:[
    {heading:'Match format',items:[
      'Each game is best of 3 rounds (first to win 2 rounds).',
      'Each set is best of 3 games (first to win 2 games takes the set).',
      'Standard knockout bracket. The grand final may be extended to best of 5 games if time allows.']},
    {heading:'Settings',items:[
      'Default versus settings: 90-second round timer, default health, no handicaps.',
      'All characters and their default kameos/variations are legal. Organisers may ban a character or stage that is found to be broken on the night.',
      'Stage for game 1 is random. After that, the loser of the previous game picks the stage.']},
    {heading:'Character picks',items:[
      'Game 1: both players pick at the same time. Either player can ask for a blind pick, done by telling the organiser.',
      'After each game, the winner must keep the same character. The loser may change character.',
      'Pick within 60 seconds when asked. Taking too long can mean a random pick.']},
    {heading:'During the match',items:[
      'Pausing mid-round without a good reason can cost you the round, at the organiser\'s call.',
      'If a controller fails or disconnects, call an organiser. The round is replayed if the fault was not the player\'s.',
      'Finishers (Fatalities, Brutalities) are fine, but do not stall or waste time.']},
  ]},
  {id:'cod-ffa',title:'Call of Duty · Free-for-all league',tag:'PC · Promod · Four-player lobbies',format:'16 players, 20 four-player lobbies, 5 matches each. Points for finishing place. The top 3 go to the Grand Final; #4 and #5 go to The Showdown.',sections:[
    {heading:'Match format',items:[
      'Each lobby is one free-for-all game between four players on the Promod config: everyone for themselves.',
      'Your finishing place is your position on the in-game scoreboard when the game ends.',
      'Every player plays 5 lobbies, on the days shown on the live board.']},
    {heading:'Points',items:[
      'Points for each game: 1st 4, 2nd 3, 3rd 2, 4th 1.',
      'A player who does not show (DNS) scores 0 for that game.',
      'The leaderboard ranks by points, then most wins, then most kills.']},
    {heading:'What comes next',items:[
      'Leaderboard #1, #2 and #3 go straight to the FFA Grand Final on Game Night.',
      'Leaderboard #4 and #5 play The Showdown against the Challenger #1 and #2 for the last Grand Final seat.',
      'The league stage is complete and its results are final.']},
  ]},
  {id:'cod-2v2',title:'Call of Duty · 2v2 league',tag:'PC · Promod · Team round robin',format:'5 fixed teams in a full round robin: every team plays every other team once. The top two teams meet in the Grand Final.',sections:[
    {heading:'Match format',items:[
      'Each match is 2 vs 2 team deathmatch on the Promod config. The organiser records each team\'s score.',
      'The higher score wins. Level scores are a draw in the league.']},
    {heading:'Points',items:[
      'Win 3 points, draw 1, loss 0. A team that forfeits loses, and its opponent gets the win.',
      'The table ranks by points, then score difference, then total score.']},
    {heading:'Teams',items:[
      'Both players must be registered on the same team. Substitutes need an organiser\'s approval.',
      'The top two teams play the 2v2 Grand Final. The league stage is complete and its results are final.']},
  ]},
  {id:'cod-challenger',title:'Call of Duty · Challenger',tag:'PC · Newcomers · FFA lobbies and 2v2 round robin',format:'A league for newcomers. The Challenger #1 and #2 go to The Showdown, and the top Challenger 2v2 team takes the Challenger 2v2 title.',sections:[
    {heading:'Challenger FFA',items:[
      '7 newcomers play their own four-player free-for-all lobbies: 4 matches each, and everyone meets every other newcomer at least once.',
      'Points are the same as the FFA league: 1st 4, 2nd 3, 3rd 2, 4th 1. A no-show (DNS) scores 0.',
      'The table ranks by points, then most wins, then most kills.']},
    {heading:'Hosts',items:[
      'Where a lobby was short of newcomers, an FFA league player filled the seat as host.',
      'A host\'s result does not count on any table. Newcomers keep the place they finished, host included.']},
    {heading:'Challenger 2v2',items:[
      'The newcomer teams play a round robin: every team plays every other team once.',
      'Win 3 points, draw 1, loss 0. The top of the table are the Challenger 2v2 champions.']},
    {heading:'What comes next',items:[
      'The Challenger #1 and #2 play The Showdown for the last seat in the FFA Grand Final.',
      'The Challenger league is complete and its results are final.']},
  ]},
  {id:'cod-showdown',title:'The Showdown',tag:'PC · 4-way free-for-all · Tue 1 Dec, 12 PM · Paradise Room',format:'FFA #4 and #5 meet the Challenger #1 and #2 in two 10-minute free-for-all games. The top scorer takes the last seat in the FFA Grand Final.',sections:[
    {heading:'Who plays',items:[
      'FFA leaderboard #4 and #5, and Challenger table #1 and #2, from the final league tables.',
      'If an FFA Grand Final finalist is out before The Showdown, the FFA seats move down one: #4 takes the Grand Final seat, and #5 and #6 play The Showdown.',
      'The organisers lock in the line-up before game 1. It is shown on the live board under Classified.']},
    {heading:'Check-in',items:[
      'Be in the Paradise Room by 11:45 AM. Game 1 starts at 12 PM.',
      'A player who is not ready within 10 minutes of being called scores DNS (0 points) for that game.']},
    {heading:'Match format',items:[
      'Two 10-minute free-for-all games, with the same settings as the league lobbies. Both games are played.',
      'Points for each game: 1st 4, 2nd 3, 3rd 2, 4th 1. DNS scores 0.']},
    {heading:'Winning and ties',items:[
      'The player with the most points after game 2 wins The Showdown.',
      'Level on points: most game wins, then most kills across both games, then the better finish in game 2.',
      'The winner plays in the FFA Grand Final on Game Night that evening, as the fourth seed.']},
    {heading:'If a player cannot play',items:[
      'The next player on the same table takes the seat: FFA #6 for an FFA seat, Challenger #3 for a Challenger seat, if they are there and can play straight away.',
      'If nobody can take the seat, the games go ahead with the players who are there.',
      'Seats are settled before game 1. A player who leaves after game 1 scores DNS for game 2 and is not replaced.']},
  ]},
  {id:'cod-finals',title:'Grand Finals',tag:'PC · Game Night · Tue 1 Dec, from 6 PM',format:'FFA: the top 3 and the Showdown winner play a best of 3. 2v2: the top two league teams play one match of two 15-minute halves for the title.',sections:[
    {heading:'Before you play',items:[
      'Check in at Game Night by 6 PM. The organisers call each final in turn. Finals have no fixed start times.',
      'The organisers assign the PCs. Set your mouse sensitivity, keybinds and audio before the game starts. Do not change anything that affects gameplay.',
      'You may bring your own mouse, keyboard or headset if an organiser checks it first.']},
    {heading:'FFA Grand Final',items:[
      'Four finalists: FFA leaderboard #1, #2 and #3, and the winner of The Showdown.',
      'Three 10-minute free-for-all games. All three games are played, whatever the score.',
      'Points for each game: 1st 4, 2nd 3, 3rd 2, 4th 1. DNS scores 0. The player with the most points after game 3 is the FFA champion.',
      'Level on points: most game wins, then most kills, then the higher league seed. The Showdown winner is seed 4.']},
    {heading:'2v2 Grand Final',items:[
      'The 2v2 league #1 and #2 play one team deathmatch on the Promod config, in two 15-minute halves.',
      'Teams switch sides at half-time: the team that attacks in the first half defends in the second, and the other way round.',
      'Both halves\' scores are added up, and the higher total wins the title.',
      'A final cannot end level: if the totals are tied, a sudden-death decider is played, and the first team to get a kill wins.']},
    {heading:'If a finalist cannot play',items:[
      'FFA, before The Showdown: if a top-3 finalist is out, every seat moves down the leaderboard. The next player takes the Grand Final seat, and the two players after them play The Showdown.',
      'FFA, after The Showdown: the runner-up of The Showdown takes the seat if they are there and can play straight away.',
      '2v2: a team must play with both of its registered players. If it cannot, the league #3 team takes its place if both of its players are there. Otherwise the team that is there wins by forfeit.',
      'Seats are settled before the final starts. Once it starts, nobody is replaced, and a player who misses a game scores DNS for it.']},
    {heading:'Crashes and results',items:[
      'If a game crashes or someone disconnects, call an organiser. The game is replayed from the start, and kills from the unfinished game do not count.',
      'Confirm each result with the organiser at the PC. It goes on the live board straight away.',
      'Raise any problem before the next game starts. Once it starts, the earlier result stands.']},
  ]},
  // Until Classified Event 02 is revealed, everyone gets this placeholder; the server swaps in the real rules after.
  {id:'cod-coc',title:'Classified · Event 02',tag:'Secret event · Game Night',format:'These rules unlock when the organisers reveal the event on Game Night.',sections:[],secret:'e2',locked:true},
  {id:'cod-mayhem',title:'Mayhem',tag:'PC · Open free-for-all · LKR 50 a game',format:'Open to everyone once the finals are done on Game Night. LKR 50 buys one 10-minute free-for-all game, just for fun.',sections:[
    {heading:'Who can play',items:[
      'Anyone at Game Night: league players, Challengers and first-timers alike.',
      'There is no sign-up form. Pay an organiser on the night and you are in the queue.']},
    {heading:'Entry',items:[
      'LKR 50 a game, paid to an organiser at the GameON desk before you play.',
      'Want another game? Pay again and you go back in the queue.',
      'Every rupee goes to the cause. If Mayhem closes before your lobby is played, you get your LKR 50 back.']},
    {heading:'How it works',items:[
      'The organisers put paid players into lobbies of 2 to 8, in the order they paid. The lobbies are on the live board under Mayhem.',
      'Each game is one 10-minute free-for-all, with the same settings as the league.',
      'Go to the PCs when your lobby is called. If you are not there within 5 minutes, the next person in the queue takes your spot and you play in the next lobby.']},
    {heading:'Just for fun',items:[
      'No points, no table, no medals and no prizes.',
      'Places and kills go on the live board. The kill counter keeps track of the night\'s top fragger, for bragging rights only.']},
    {heading:'Fair play',items:[
      'The general rules still apply: no cheats, macros, exploits or abuse.',
      'The organisers decide when Mayhem ends, and their decision is final.']},
  ]},
];
