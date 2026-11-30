import express, { type Request, type Response, type NextFunction } from 'express';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { Auth } from './auth';
import { JsonStore } from './store';
import { AppError, publicEvent, entrantName, moneySummary } from '../shared/domain';
import { registrationCatalogue } from '../shared/registration';
import { rulesFor } from './secret-rules';

function token(req:Request){return req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith('gameon_session='))?.slice(15);}
function csv(rows:unknown[][]){return '\uFEFF'+rows.map(row=>row.map(cell=>{let s=String(cell??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n');}
export function createApp({store,auth,origin,trustProxy=0,registrationLimit=300,liveStreamLimit=500}:{store:JsonStore;auth:Auth;origin:string;trustProxy?:number;registrationLimit?:number;liveStreamLimit?:number}){
  const app=express();app.disable('x-powered-by');
  // Behind a reverse proxy the socket address is the proxy, so req.ip must come from its forwarded header.
  if(trustProxy>0)app.set('trust proxy',trustProxy);
  app.use((_req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin'});next();});
  app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});app.use(express.json({limit:'1mb'}));
  const privateOnly=(req:Request,_res:Response,next:NextFunction)=>auth.authorised(token(req))?next():next(new AppError('Please sign in to the organiser area',401));
  app.use('/api',(req,_res,next)=>{if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin!==origin)return next(new AppError('Request origin was not accepted',403));next();});
  const session=(res:Response)=>{res.cookie('gameon_session',auth.createSession(),{httpOnly:true,sameSite:'strict',secure:origin.startsWith('https:'),maxAge:8*60*60000,path:'/'});res.json({authenticated:true});};
  app.get('/api/session',async(req,res)=>res.json({authenticated:auth.authorised(token(req)),configured:await auth.configured(),setupAllowed:['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)}));
  app.post('/api/setup',async(req,res)=>{if(!['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname))throw new AppError('Initial password setup must be performed on localhost',403);auth.guard(req.ip||'local');await auth.setup(req.body?.password);session(res);});
  // Only wrong passwords count toward the lockout, so busy shared networks and successful sign-ins are not penalised.
  app.post('/api/login',async(req,res)=>{const ip=req.ip||'local';auth.guard(ip);try{await auth.login(req.body?.password);}catch(e){if(e instanceof AppError&&e.status===401)auth.fail(ip);throw e;}auth.clear(ip);session(res);});
  app.post('/api/logout',(req,res)=>{auth.logout(token(req));res.clearCookie('gameon_session',{path:'/'});res.json({ok:true});});
  app.get('/api/live',(_req,res)=>res.json(publicEvent(store.read())));
  // Server-sent events: each viewer gets the public board on connect and again after every saved change.
  // The cap keeps a crowd of open tabs from exhausting the server; extra viewers fall back to polling /api/live.
  const liveViewers=new Set<Response>();
  const pushLive=()=>{if(!liveViewers.size)return;const message=`data: ${JSON.stringify(publicEvent(store.read()))}\n\n`;for(const viewer of liveViewers)viewer.write(message);};
  store.subscribe(pushLive);
  setInterval(()=>{for(const viewer of liveViewers)viewer.write(': keep-alive\n\n');},25000).unref();
  app.get('/api/live/stream',(req,res)=>{
    if(liveViewers.size>=liveStreamLimit)throw new AppError('The live board is busy. Updates will continue every few seconds.',503);
    res.set({'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Accel-Buffering':'no'});res.flushHeaders();
    res.write(`retry: 5000\ndata: ${JSON.stringify(publicEvent(store.read()))}\n\n`);
    liveViewers.add(res);req.on('close',()=>liveViewers.delete(res));
  });
  // Open streams never finish on their own, so shutdown ends them before waiting for requests to drain.
  app.locals.closeLiveViewers=()=>{for(const viewer of liveViewers)viewer.end();liveViewers.clear();};
  // The COD scorecard is the public live page. Results are inlined so the first paint is already current;
  // signed-in organisers get the editable version, everyone else a read-only board fed by /api/live/stream.
  let codPage:Promise<string>|undefined;
  app.get(['/live','/live/'],async(req,res)=>{
    codPage??=readFile(new URL('./live/cod.html',import.meta.url),'utf8');
    let html:string;try{html=await codPage;}catch(e){codPage=undefined;throw e;}
    const cod=store.read().cod;const boot=JSON.stringify({cod,rules:rulesFor(cod.reveal),edit:auth.authorised(token(req))}).replace(/</g,'\\u003c');
    res.set('Cache-Control','no-store').type('html').send(html.replace('<!--COD-BOOT-->',()=>`<script>window.COD_BOOT=${boot};</script>`));
  });
  app.get('/api/cod',(_req,res)=>res.json(store.read().cod));
  // Public rules for /live/rules and the Rules pop-ups on /live; a secret event's rules appear once it is revealed.
  app.get('/api/rules',(_req,res)=>res.json(rulesFor(store.read().cod.reveal)));
  app.post('/api/cod',privateOnly,async(req,res)=>res.json(await store.updateCod(req.body)));
  app.get('/api/registration',(_req,res)=>res.json(registrationCatalogue(store.read())));
  // With GAMEON_TRUST_PROXY unset this is the socket address, so behind a proxy it is one shared limit.
  // Office networks also share one public address, so the limit must allow many colleagues per minute.
  const registrationAttempts=new Map<string,{count:number;until:number}>();
  app.post('/api/register',async(req,res)=>{
    const now=Date.now();const key=req.ip||'local';
    for(const [ip,entry] of registrationAttempts)if(entry.until<=now)registrationAttempts.delete(ip);
    if(!registrationAttempts.has(key)){
      if(registrationAttempts.size>=1000)throw new AppError('Registration is busy. Please try again in a minute.',429);
      registrationAttempts.set(key,{count:0,until:now+60000});
    }
    const entry=registrationAttempts.get(key)!;
    if(++entry.count>registrationLimit){res.set('Retry-After','60');throw new AppError('Too many registration attempts. Please wait a minute and try again.',429);}
    res.status(201).json(await store.register(req.body));
  });
  app.get('/api/state',privateOnly,(_req,res)=>res.json(store.read()));
  app.post('/api/command',privateOnly,async(req,res)=>{const command=z.object({revision:z.number().int().min(0),type:z.string().max(100),payload:z.record(z.unknown())}).parse(req.body);res.json(await store.transact(command.revision,command));});
  app.get('/api/backup',privateOnly,(_req,res)=>{res.attachment(`gameon-backup-${new Date().toISOString().slice(0,10)}.json`);res.type('application/json').send(JSON.stringify(store.read(),null,2));});
  app.get('/api/export/registrations',privateOnly,(_req,res)=>{
    const s=store.read();const balances=moneySummary(s).balances;
    const rows:unknown[][]=[['Reference','Registered at','Name','Email','Department / organisation','Phone','Entry type','Selection','Games','Play options and prices','Other players / teams','Total price (LKR)','Participant balance (LKR)'],...s.registrations.map(r=>{const p=s.participants.find(p=>p.id===r.participantId);return [r.id,r.createdAt,p?.name,p?.email,p?.department,p?.phone,r.registrationType,r.bundleName,r.gameNames.join(', '),r.lineItems.map(i=>`${i.gameName}: ${i.optionName} (${i.format}) - LKR ${i.price} per ${i.priceBasis}`).join('; '),r.lineItems.map(i=>[i.teamName,...i.participantIds.filter(id=>id!==r.participantId).map(id=>s.participants.find(p=>p.id===id)?.name||'')].filter(Boolean).join(', ')).filter(Boolean).join('; '),r.amount,balances.find(b=>b.id===r.participantId)?.balance];})];
    res.attachment('gameon-registrations.csv').type('text/csv').send(csv(rows));
  });
  app.get('/api/export/:kind',privateOnly,(req,res)=>{const s=store.read();let rows:unknown[][];switch(req.params.kind){case 'participants':rows=[['Name','Department','Email','Phone','Contact','Checked in'],...s.participants.map(p=>[p.name,p.department,p.email,p.phone,p.contact,p.checkedIn?'Yes':'No'])];break;case 'matches':rows=[['Tournament','Round','Entrant A','Entrant B','Status','Score A','Score B','Winner','Scheduled time','Station'],...s.matches.map(m=>[s.tournaments.find(t=>t.id===m.tournamentId)?.name,m.round,entrantName(s,m.a),entrantName(s,m.b),m.bye?'bye':m.status,m.scoreA,m.scoreB,m.winnerId?entrantName(s,m.winnerId):'',m.scheduledAt,s.stations.find(x=>x.id===m.stationId)?.name])];break;case 'ledger':rows=[['Date','Type','Amount (LKR)','Participant','Description','Voided'],...s.ledger.map(e=>[e.createdAt,e.kind,e.amount,e.participantId?entrantName(s,e.participantId):'',e.note,e.voided?'Yes':'No'])];break;default:throw new AppError('Unknown export',404);}res.attachment(`gameon-${req.params.kind}.csv`).type('text/csv').send(csv(rows));});
  app.use('/api',(_req,_res,next)=>next(new AppError('API route not found',404)));
  app.use((error:unknown,_req:Request,res:Response,_next:NextFunction)=>{if(error instanceof z.ZodError){res.status(400).json({error:error.issues.map(e=>`${e.path.join('.')}: ${e.message}`).join('; ')});return;}const kind=(error as {type?:string})?.type;if(kind==='entity.parse.failed'){res.status(400).json({error:'The request body is not valid JSON'});return;}if(kind==='entity.too.large'){res.status(413).json({error:'The request is too large'});return;}const status=error instanceof AppError?error.status:500;if(status===500)console.error(error);res.status(status).json({error:status===500?'The operation could not be saved. Your previous data is preserved. Check the server log.':(error as Error).message});});
  return app;
}
