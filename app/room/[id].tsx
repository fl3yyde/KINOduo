import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Platform, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { io, Socket } from "socket.io-client";
import { useVideoPlayer, VideoView } from "expo-video";
import { parseVideoUrl, ParsedVideo } from "../video";

const SERVER = process.env.EXPO_PUBLIC_SERVER_URL || "https://kinoduo.onrender.com";
const IFrame = "iframe" as any;

export default function Room() {
  const { id, name, videoUrl: initialUrl } = useLocalSearchParams<{id:string;name?:string;videoUrl?:string}>();
  const router = useRouter();
  const [url,setUrl] = useState(typeof initialUrl === "string" ? initialUrl : "");
  const [draft,setDraft] = useState(typeof initialUrl === "string" ? initialUrl : "");
  const [members,setMembers] = useState<string[]>([]);
  const [chat,setChat] = useState<{name:string;message:string}[]>([]);
  const [message,setMessage] = useState("");
  const [status,setStatus] = useState("Подключаемся…");
  const [notice,setNotice] = useState("");
  const frame = useRef<any>(null);
  const parsed = useMemo<ParsedVideo | null>(() => parseVideoUrl(url), [url]);
  const nativePlayer = useVideoPlayer(null, p => { p.loop = false; });
  const socket = useMemo<Socket>(() => io(SERVER,{autoConnect:false,transports:["websocket"]}),[]);

  const providerCommand = (action:string, position?:number) => {
    if (Platform.OS !== "web" || !frame.current?.contentWindow || !parsed) return;
    const target = frame.current.contentWindow;
    if (parsed.provider === "youtube") {
      const func = action === "play" ? "playVideo" : action === "pause" ? "pauseVideo" : "seekTo";
      const args = action === "seek" ? [position || 0, true] : [];
      target.postMessage(JSON.stringify({ event:"command", func, args }), "https://www.youtube.com");
    } else if (parsed.provider === "rutube") {
      const type = action === "play" ? "player:play" : action === "pause" ? "player:pause" : "player:setCurrentTime";
      const data = action === "seek" ? { time: position || 0 } : {};
      target.postMessage(JSON.stringify({ type, data }), "https://rutube.ru");
    } else {
      // VK embed JS API (js_api=1). It is available after the VK player script initializes.
      const w = window as any;
      const vkPlayer = w.VK?.VideoPlayer && frame.current ? w.VK.VideoPlayer(frame.current) : null;
      if (vkPlayer) {
        if (action === "play") vkPlayer.play?.();
        if (action === "pause") vkPlayer.pause?.();
        if (action === "seek") vkPlayer.seek?.(position || 0);
      } else {
        setNotice("Плеер VK загружен. Если внешнее управление недоступно в этой версии плеера, используйте его собственные кнопки.");
      }
    }
  };

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined" && !(window as any).VK) {
      const script = document.createElement("script");
      script.src = "https://vk.com/js/api/videoplayer.js";
      script.async = true;
      document.head.appendChild(script);
    }
    socket.connect();
    socket.on("connect",()=>{
      setStatus("На связи");
      socket.emit("room:join",{roomId:id,userName:name || "Гость"});
      if (typeof initialUrl === "string" && initialUrl.trim()) {
        socket.emit("playback:command",{roomId:id,action:"load",videoUrl:initialUrl,position:0});
      }
    });
    socket.on("room:members",(list:string[])=>setMembers(list));
    socket.on("room:state",(state:any)=>{
      if(state.videoUrl && state.videoUrl !== url) { setUrl(state.videoUrl); setDraft(state.videoUrl); }
      if(state.action) providerCommand(state.action, state.position);
    });
    socket.on("playback:command",(cmd:any)=>{
      if(cmd.videoUrl && cmd.videoUrl !== url) {setUrl(cmd.videoUrl);setDraft(cmd.videoUrl);}
      if(cmd.action === "play" || cmd.action === "pause" || cmd.action === "seek") providerCommand(cmd.action, cmd.position);
    });
    socket.on("chat:message",(item:{name:string;message:string})=>setChat(old=>[...old,item].slice(-60)));
    socket.on("disconnect",()=>setStatus("Соединение потеряно"));
    return ()=>{socket.removeAllListeners();socket.disconnect();};
  },[socket,id,name,initialUrl]);

  // Telegram Mini App: expand the web app to use the available screen height.
  useEffect(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const tg = (window as any).Telegram?.WebApp;
      tg?.ready?.(); tg?.expand?.();
    }
  }, []);

  const sendCommand=(action:string,position?:number)=>{
    providerCommand(action, position);
    socket.emit("playback:command",{roomId:id,action,position,videoUrl:url});
  };
  const applyUrl=()=>{
    const clean=draft.trim();
    if(!clean)return;
    const video=parseVideoUrl(clean);
    if(!video){setNotice("Не удалось распознать ссылку. Поддерживаются YouTube, RUTUBE и ссылки VK формата vk.com/video-123_456.");return;}
    setNotice(`${video.label}: ссылка распознана. Если автор или площадка запретили встраивание, плеер может не запуститься.`);
    setUrl(clean);
    socket.emit("playback:command",{roomId:id,action:"load",videoUrl:clean,position:0});
  };
  const sendChat=()=>{if(!message.trim())return;socket.emit("chat:send",{roomId:id,message:message.trim()});setMessage("");};
  const copyRoom=()=>{
    const text=typeof window !== "undefined" ? `${window.location.origin}/room/${id}` : String(id);
    if(Platform.OS === "web") (navigator as any).clipboard?.writeText(text).then(()=>setNotice("Ссылка на комнату скопирована."));
  };

  return <ScrollView style={s.page} contentContainerStyle={s.wrap}>
    <View style={s.top}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹  KINO.duo</Text></Pressable><Text style={s.live}>● {status}</Text></View>
    <Text style={s.kicker}>КОМНАТА ПРОСМОТРА</Text>
    <View style={s.headingRow}><Text style={s.title}>Комната {id}</Text><Text style={s.count}>{members.length} участников</Text></View>
    <View style={s.player}>
      {parsed && Platform.OS === "web" ? <IFrame key={parsed.embedUrl} ref={frame} src={parsed.embedUrl} title={`${parsed.label} player`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowFullScreen style={{width:"100%",height:"100%",border:0}} /> : parsed ?
        <View style={s.empty}><Text style={s.playIcon}>▶</Text><Text style={s.emptyTitle}>{parsed.label}</Text><Text style={s.emptyText}>Откройте KINO.duo в Telegram или браузере, чтобы использовать встроенный плеер.</Text><Pressable onPress={()=>Linking.openURL(parsed.originalUrl)}><Text style={s.copy}>Открыть видео отдельно</Text></Pressable></View> :
        <View style={s.empty}><Text style={s.playIcon}>▶</Text><Text style={s.emptyTitle}>Ваш общий экран</Text><Text style={s.emptyText}>Добавьте ссылку на YouTube, VK Видео или RUTUBE</Text></View>}
    </View>
    <View style={s.controls}>
      <Pressable style={s.control} onPress={()=>sendCommand("play")}><Text style={s.controlText}>▶  Смотреть</Text></Pressable>
      <Pressable style={s.control} onPress={()=>sendCommand("pause")}><Text style={s.controlText}>Ⅱ  Пауза</Text></Pressable>
      <Pressable style={s.control} onPress={()=>sendCommand("seek",0)}><Text style={s.controlText}>В начало</Text></Pressable>
      <Pressable style={s.control} onPress={()=>setNotice("Перемотка синхронизируется, когда выбранный плеер поддерживает внешнее управление.")}><Text style={s.controlText}>Перемотка</Text></Pressable>
    </View>
    <View style={s.panel}>
      <Text style={s.panelTitle}>Ссылка на видео</Text>
      <TextInput value={draft} onChangeText={setDraft} placeholder="Вставь ссылку YouTube / VK / RUTUBE" placeholderTextColor="#778192" autoCapitalize="none" style={s.input}/>
      <Pressable style={s.add} onPress={applyUrl}><Text style={s.addText}>Загрузить видео для всех</Text></Pressable>
      {!!notice && <Text style={s.hint}>{notice}</Text>}
      <Text style={s.hint}>Видео должно быть доступно для встраивания. Некоторые ролики, приватные материалы и контент с ограничениями могут не открываться.</Text>
    </View>
    <View style={s.panel}>
      <Text style={s.panelTitle}>Участники · {members.length}</Text>
      <Text style={s.members}>{members.length ? members.join("  ·  ") : "Ожидаем участников…"}</Text>
      <Pressable onPress={copyRoom}><Text style={s.copy}>Код комнаты: {id} · Скопировать приглашение</Text></Pressable>
    </View>
    <View style={s.panel}>
      <Text style={s.panelTitle}>Общий чат</Text>
      <View style={s.chat}>{chat.length ? chat.map((m,i)=><Text key={i} style={s.chatLine}><Text style={s.chatName}>{m.name}: </Text>{m.message}</Text>) : <Text style={s.hint}>Пока сообщений нет. Поздоровайтесь!</Text>}</View>
      <View style={s.chatRow}><TextInput value={message} onChangeText={setMessage} placeholder="Написать сообщение…" placeholderTextColor="#778192" style={[s.input,{flex:1}]}/><Pressable onPress={sendChat} style={s.send}><Text style={s.sendText}>➤</Text></Pressable></View>
    </View>
    <Text style={s.foot}>KINO.duo · WATCH TOGETHER</Text>
  </ScrollView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#090B10"},wrap:{padding:18,maxWidth:950,width:"100%",alignSelf:"center",paddingBottom:50},top:{height:48,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},back:{color:"#F4F5F7",fontSize:16,fontWeight:"900"},live:{color:"#B7F36B",fontSize:11},kicker:{color:"#B7F36B",fontSize:10,letterSpacing:2,fontWeight:"800",marginTop:26},headingRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:8,marginBottom:18},title:{color:"#F4F5F7",fontSize:29,fontWeight:"900"},count:{color:"#9BA5B4",fontSize:12},player:{width:"100%",aspectRatio:16/9,backgroundColor:"#141A24",borderRadius:17,overflow:"hidden",borderWidth:1,borderColor:"#283140"},empty:{flex:1,alignItems:"center",justifyContent:"center",padding:20},playIcon:{color:"#B7F36B",fontSize:35},emptyTitle:{color:"#F4F5F7",fontSize:18,fontWeight:"800",marginTop:12},emptyText:{color:"#929DAD",fontSize:12,marginTop:7,textAlign:"center"},controls:{flexDirection:"row",gap:8,flexWrap:"wrap",marginTop:12},control:{backgroundColor:"#171D28",borderWidth:1,borderColor:"#303846",paddingVertical:12,paddingHorizontal:14,borderRadius:10},controlText:{color:"#E9EDF3",fontWeight:"700",fontSize:12},panel:{backgroundColor:"#131720",borderWidth:1,borderColor:"#252C38",borderRadius:16,padding:17,marginTop:15},panelTitle:{color:"#F4F5F7",fontSize:16,fontWeight:"800",marginBottom:13},input:{height:46,backgroundColor:"#0D1118",borderColor:"#303846",borderWidth:1,borderRadius:10,paddingHorizontal:12,color:"#F4F5F7",fontSize:12},add:{backgroundColor:"#B7F36B",borderRadius:10,alignItems:"center",padding:13,marginTop:9},addText:{color:"#11170B",fontWeight:"900",fontSize:13},hint:{color:"#7E8999",fontSize:11,lineHeight:17,marginTop:10},members:{color:"#BFC7D2",fontSize:13},copy:{color:"#B7F36B",fontSize:11,marginTop:13},chat:{minHeight:45,maxHeight:180},chatLine:{color:"#C7CED8",fontSize:13,lineHeight:21},chatName:{color:"#B7F36B",fontWeight:"800"},chatRow:{flexDirection:"row",gap:8,marginTop:12},send:{width:46,borderRadius:10,backgroundColor:"#B7F36B",alignItems:"center",justifyContent:"center"},sendText:{color:"#10150A",fontWeight:"900",fontSize:18},foot:{textAlign:"center",color:"#596273",fontSize:9,letterSpacing:1.5,marginTop:28}
});
