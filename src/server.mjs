import express from 'express';
import {createServer,getServerPort,context,redis,reddit} from '@devvit/web/server';
import {day,challenge,valid} from './engine.mjs';
const app=express();app.use(express.json({limit:'16kb'}));const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){console.error(e);res.status(500).json({error:'Request failed. Please retry.'});}};
const level=x=>[3,4,5,6].includes(Number(x))?Number(x):4;
const scope=()=>context.subredditId;const key=(d,n)=>'scores:'+scope()+':'+d+':'+n;
app.post('/api/start',wrap(async(req,res)=>{const u=context.userId,n=level(req.body.n),d=day();if(context.postData?.date && context.postData.date!==d)return res.status(400).json({error:'This daily post has expired; open today’s post or play practice.'});if(!u)return res.status(401).json({error:'Sign in for ranked play'});const id=crypto.randomUUID();await redis.set('run:'+u+':'+id,JSON.stringify({n,d,start:Date.now(),community:scope()}),{expiration:new Date(Date.now()+3600000)});res.json({id,d,...challenge(d,n)});}));
app.post('/api/finish',wrap(async(req,res)=>{const u=context.userId,{id,path}=req.body;if(!u||typeof id!=='string'||!/^[0-9a-f-]{36}$/.test(id))return res.status(400).json({error:'Invalid run'});const k='run:'+u+':'+id,raw=await redis.get(k);if(!raw)return res.status(400).json({error:'Run expired'});const {d,n,start,community}=JSON.parse(raw),ms=Date.now()-start;if(community!==scope()||d!==day()||ms<500||ms>=3600000||!valid(path,challenge(d,n)))return res.status(400).json({error:'Invalid solution'});const name=await reddit.getCurrentUsername();if(!name)return res.status(401).json({error:'Sign in required'});const score=(path.length-1)*4000000+ms;const lb=key(d,n),old=await redis.zScore(lb,name);if(old==null||score<old)await redis.zAdd(lb,{member:name,score});await redis.del(k);res.json({moves:path.length-1,ms});}));
app.get('/api/leaderboard',wrap(async(req,res)=>res.json({rows:await redis.zRange(key(day(),level(req.query.n)),0,9,{by:'rank'})})));
async function publish(){const d=day(),k='published:'+scope()+':'+d;if(await redis.get(k))return null;const lock=await redis.hSetNX('publish-lock:'+scope(),d,'pending');if(!lock)return null;
const post=await reddit.submitCustomPost({title:'WordShift • Daily ladder '+d,entry:'default',postData:{date:d}});await redis.set(k,post.id,{expiration:new Date(Date.now()+172800000)});
for(const n of [3,4,5,6]){const c=challenge(d,n);await reddit.submitComment({id:post.id,text:'**Level '+(n-2)+' · '+n+' letters**\n\n'+c.start.toUpperCase()+' → '+c.target.toUpperCase()+'\n\nPar: '+c.par+' moves. Change exactly one letter per move, using valid words. Play in the interactive post; please hide solution spoilers.'});}return post;}
app.post('/internal/menu/create',wrap(async(req,res)=>{const p=await publish();res.json(p?{navigateTo:p.url}:{showToast:'Today’s challenge already exists or needs moderator review.'});}));
app.post('/internal/menu/enable',wrap(async(req,res)=>{await redis.set('auto:'+scope(),'yes');res.json({showToast:'Daily WordShift posts enabled (UTC midnight).'});}));
app.post('/internal/menu/disable',wrap(async(req,res)=>{await redis.del('auto:'+scope());res.json({showToast:'Daily WordShift posts disabled.'});}));
app.post('/internal/cron/daily',wrap(async(req,res)=>{if(await redis.get('auto:'+scope())==='yes')await publish();res.json({ok:true});}));

const rewardBadges=['Comet','Moon','Star','Aurora','Crystal','Nova','Galaxy'];
const rewardKey=()=> 'reward:v1:'+context.userId;
async function rewardState(){const entries=await redis.hGetAll(rewardKey());const items=Object.entries(entries||{}).sort(([a],[b])=>b.localeCompare(a)).map(([date,badge])=>({date,badge}));return {claimed:items.some(x=>x.date===day()),items};}
app.get('/api/rewards',wrap(async(req,res)=>{if(!context.userId)return res.status(401).json({error:'Sign in to collect rewards.'});res.json(await rewardState());}));
app.post('/api/rewards/claim',wrap(async(req,res)=>{if(!context.userId)return res.status(401).json({error:'Sign in to collect rewards.'});const d=day();const badge=rewardBadges[Math.floor(Date.now()/86400000)%rewardBadges.length];await redis.hSetNX(rewardKey(),d,badge);res.json(await rewardState());}));
app.post('/api/community/join',wrap(async(req,res)=>{if(!context.userId)return res.status(401).json({error:'Sign in to join.'});try{await reddit.subscribeToCurrentSubreddit();res.json({ok:true});}catch(e){console.error('Subscribe failed',e);res.status(403).json({error:'In-app joining is not available or was declined.'});}}));

createServer(app).listen(getServerPort());
