import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";

type Member = { socketId: string; name: string };
type Room = { members: Map<string, Member>; videoUrl: string; position: number; playing: boolean; updatedAt: number };
const rooms = new Map<string, Room>();

const app = express();
app.use(cors());
app.get("/health", (_req,res)=>res.json({ok:true,service:"kinoduo-server"}));
const httpServer = createServer(app);
const io = new Server(httpServer,{cors:{origin:"*"}});

function getRoom(id:string):Room {
  let room=rooms.get(id);
  if(!room){room={members:new Map(),videoUrl:"",position:0,playing:false,updatedAt:Date.now()};rooms.set(id,room);}
  return room;
}
function emitMembers(roomId:string) {
  const room=rooms.get(roomId); if(!room)return;
  io.to(roomId).emit("room:members",Array.from(room.members.values()).map(m=>m.name));
}

io.on("connection",socket=>{
  socket.on("room:join",({roomId,userName}:{roomId:string;userName:string})=>{
    if(!roomId)return;
    const id=String(roomId).toUpperCase().slice(0,12);
    const room=getRoom(id);
    socket.join(id);
    room.members.set(socket.id,{socketId:socket.id,name:String(userName||"Гость").slice(0,24)});
    socket.data.roomId=id;
    socket.emit("room:state",{videoUrl:room.videoUrl,position:room.position,playing:room.playing});
    emitMembers(id);
  });

  socket.on("playback:command",(cmd:{roomId:string;action:string;videoUrl?:string;position?:number})=>{
    const id=String(cmd?.roomId||"").toUpperCase();
    const room=rooms.get(id); if(!room || !room.members.has(socket.id))return;
    if(cmd.action==="load" && typeof cmd.videoUrl==="string"){room.videoUrl=cmd.videoUrl;room.position=0;room.playing=false;}
    if(typeof cmd.position==="number" && Number.isFinite(cmd.position))room.position=Math.max(0,cmd.position);
    if(cmd.action==="play")room.playing=true;
    if(cmd.action==="pause")room.playing=false;
    room.updatedAt=Date.now();
    io.to(id).emit("playback:command",{action:cmd.action,videoUrl:room.videoUrl,position:room.position});
  });

  socket.on("chat:send",(payload:{roomId:string;message:string})=>{
    const id=String(payload?.roomId||"").toUpperCase();
    const room=rooms.get(id); const member=room?.members.get(socket.id);
    const message=String(payload?.message||"").trim().slice(0,500);
    if(!room || !member || !message)return;
    io.to(id).emit("chat:message",{name:member.name,message,at:Date.now()});
  });

  socket.on("disconnect",()=>{
    const id=socket.data.roomId as string|undefined;
    if(!id)return;
    const room=rooms.get(id); if(!room)return;
    room.members.delete(socket.id); emitMembers(id);
    if(room.members.size===0)rooms.delete(id);
  });
});

const port=Number(process.env.PORT||3001);
httpServer.listen(port,()=>console.log(`KINODUO server listening on :${port}`));
