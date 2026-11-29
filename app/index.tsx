import { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

const featured = [
  { title: "Откройте вечер кино", subtitle: "Соберите друзей в одной комнате", tag: "СОВМЕСТНЫЙ ПРОСМОТР" },
  { title: "Один экран — одна компания", subtitle: "Смотрите синхронно с любого устройства", tag: "WATCH PARTY" }
];

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [roomCode, setRoomCode] = useState("");

  const createRoom = () => {
    const id = Math.random().toString(36).slice(2, 8).toUpperCase();
    router.push({ pathname: `/room/${id}`, params: { name: name.trim() || "Гость", videoUrl } });
  };

  const joinRoom = () => {
    const id = roomCode.trim().toUpperCase();
    if (id.length >= 4) router.push({ pathname: `/room/${id}`, params: { name: "Гость" } });
  };

  return <ScrollView style={s.page} contentContainerStyle={s.container}>
    <StatusBar style="light" />
    <View style={s.nav}>
      <View style={s.logoMark}><Text style={s.logoIcon}>▶</Text></View>
      <Text style={s.logo}>KINO<Text style={s.logoAccent}>.duo</Text></Text>
      <Text style={s.navLabel}>WATCH TOGETHER</Text>
    </View>

    <View style={s.hero}>
      <Text style={s.eyebrow}>КИНО БЛИЖЕ, ДАЖЕ НА РАССТОЯНИИ</Text>
      <Text style={s.heroTitle}>Смотрите{`\n`}<Text style={s.accent}>вместе.</Text></Text>
      <Text style={s.heroText}>Создайте комнату, пригласите друзей и смотрите видео синхронно — каждый со своего устройства.</Text>
      <View style={s.pills}>
        <Text style={s.pill}>● Синхронный плеер</Text>
        <Text style={s.pill}>● Общая комната</Text>
      </View>
    </View>

    <View style={s.card}>
      <Text style={s.cardTitle}>Начать просмотр</Text>
      <Text style={s.label}>ВАШЕ ИМЯ</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Как вас называть?" placeholderTextColor="#687080" style={s.input} />
      <Text style={s.label}>ССЫЛКА НА ВИДЕО <Text style={s.optional}>(необязательно)</Text></Text>
      <TextInput value={videoUrl} onChangeText={setVideoUrl} placeholder="Ссылка YouTube / VK / RUTUBE" placeholderTextColor="#687080" autoCapitalize="none" style={s.input} />
      <Pressable onPress={createRoom} style={s.primary}><Text style={s.primaryText}>＋  Создать комнату</Text></Pressable>
      <View style={s.or}><View style={s.line}/><Text style={s.orText}>ИЛИ ВОЙТИ ПО КОДУ</Text><View style={s.line}/></View>
      <TextInput value={roomCode} onChangeText={setRoomCode} placeholder="Введи код комнаты" placeholderTextColor="#687080" autoCapitalize="characters" style={s.input} />
      <Pressable onPress={joinRoom} style={s.secondary}><Text style={s.secondaryText}>Присоединиться</Text></Pressable>
    </View>

    <View style={s.feature}>
      <Text style={s.featureTag}>{featured[0].tag}</Text>
      <Text style={s.featureTitle}>{featured[0].title}</Text>
      <Text style={s.featureText}>{featured[0].subtitle}</Text>
    </View>
    <Text style={s.footer}>KINO.duo · ПЕРВАЯ ВЕРСИЯ 0.2</Text>
  </ScrollView>;
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:"#090B10"}, container:{padding:22,maxWidth:850,width:"100%",alignSelf:"center",paddingBottom:50},
  nav:{height:58,flexDirection:"row",alignItems:"center",gap:10},logoMark:{width:34,height:34,borderRadius:11,backgroundColor:"#B7F36B",alignItems:"center",justifyContent:"center"},logoIcon:{color:"#10150A",fontWeight:"900"},logo:{fontSize:20,fontWeight:"900",letterSpacing:1.2,color:"#F4F5F7"},logoAccent:{color:"#B7F36B"},navLabel:{marginLeft:"auto",fontSize:10,letterSpacing:2,color:"#697181"},
  hero:{paddingTop:52,paddingBottom:28},eyebrow:{color:"#B7F36B",fontSize:10,fontWeight:"800",letterSpacing:2},heroTitle:{fontSize:58,lineHeight:62,fontWeight:"900",color:"#F4F5F7",marginTop:16},accent:{color:"#B7F36B"},heroText:{fontSize:16,lineHeight:25,color:"#A5ACB9",maxWidth:540,marginTop:15},pills:{flexDirection:"row",gap:9,marginTop:22,flexWrap:"wrap"},pill:{color:"#C8D0DB",fontSize:11,borderWidth:1,borderColor:"#292F3A",borderRadius:30,paddingVertical:8,paddingHorizontal:12},
  card:{backgroundColor:"#131720",borderColor:"#252C38",borderWidth:1,borderRadius:22,padding:22,marginTop:12},cardTitle:{fontSize:22,fontWeight:"800",color:"#F4F5F7",marginBottom:22},label:{fontSize:10,fontWeight:"800",letterSpacing:1.5,color:"#8E98A8",marginBottom:8,marginTop:12},optional:{fontWeight:"400",letterSpacing:0,color:"#687080"},input:{height:49,borderWidth:1,borderColor:"#303846",backgroundColor:"#0D1118",borderRadius:12,paddingHorizontal:14,color:"#F4F5F7",fontSize:14},primary:{height:52,backgroundColor:"#B7F36B",borderRadius:13,alignItems:"center",justifyContent:"center",marginTop:18},primaryText:{color:"#11170B",fontWeight:"900",fontSize:15},or:{flexDirection:"row",alignItems:"center",gap:12,marginVertical:20},line:{height:1,backgroundColor:"#303846",flex:1},orText:{fontSize:9,color:"#778192",letterSpacing:1.4},secondary:{height:48,borderWidth:1,borderColor:"#414B5B",borderRadius:12,alignItems:"center",justifyContent:"center",marginTop:12},secondaryText:{color:"#E5E9EF",fontWeight:"700"},
  feature:{marginTop:28,padding:22,borderRadius:18,backgroundColor:"#171D28",borderWidth:1,borderColor:"#283140"},featureTag:{fontSize:9,letterSpacing:2,color:"#B7F36B",fontWeight:"800"},featureTitle:{fontSize:22,fontWeight:"800",color:"#F4F5F7",marginTop:12},featureText:{fontSize:13,color:"#9BA5B4",marginTop:6},footer:{color:"#596273",fontSize:9,letterSpacing:1.5,textAlign:"center",marginTop:34}
});
