const $ = (id) => document.getElementById(id);
const chat = $("chat");
const input = $("commandInput");
let recognition = null;
let listening = false;
let waitingForCommand = false;
const WAKE = "hey melithius";
const store = {
  load(){try{return JSON.parse(localStorage.getItem("melithius-chat")||"[]");}catch(e){return [];}},
  save(v){try{localStorage.setItem("melithius-chat",JSON.stringify(v));}catch(e){}}
};

function addMessage(text, who="assistant") {
  const row = document.createElement("div");
  row.className = `message ${who}`;
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = who === "assistant" ? "M" : "YOU";
  const body = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = who === "assistant" ? "Melithius AI" : "You";
  const p = document.createElement("p");
  p.textContent = text;
  body.append(name,p); row.append(avatar,body); chat.append(row); chat.scrollTop=chat.scrollHeight;
  store.save([...store.load(),{text,who}].slice(-40));
}
function reply(text) {
  const lower = text.toLowerCase().trim().replace(/^[,.\s]+|[.?!]+$/g,"");
  if (lower === "help") return "Try: time, date, search for <topic>, open YouTube, open Google, open WhatsApp, status.";
  if (/^(what('s| is) the )?time( is it)?$|^what time is it$/.test(lower)) return "The time is " + new Date().toLocaleTimeString("en-ZA",{hour:"2-digit",minute:"2-digit"}) + ".";
  if (/^(what('s| is) (the |today's )?)?date( today)?$/.test(lower)) return "Today is " + new Date().toLocaleDateString("en-ZA",{weekday:"long",day:"numeric",month:"long",year:"numeric"}) + ".";
  if (lower.includes("status")) return "Stage 1 is running. The interface and local conversation storage are ready.";
  if (lower.includes("offline")) return "The app shell can work offline after it has been hosted securely and cached. Voice recognition and AI answers may still require internet or downloaded on-device models.";
  if (lower.includes("security") || lower.includes("scan") || lower.includes("hack")) return "Cybersecurity tools are planned for Stage 3. Testing will be limited to systems you own or are authorised to assess.";
  return "I received your command. The AI reasoning service will be connected in a later stage. For now, this is the Stage 1 interface prototype.";
}
const SITES={youtube:"https://www.youtube.com",google:"https://www.google.com",whatsapp:"https://web.whatsapp.com"};
function linkFor(text){
  const t=text.trim().replace(/[.?!]+$/,"");
  const s=t.match(/^(?:search(?: for)?|google) (.+)/i);
  if(s) return {url:"https://www.google.com/search?q="+encodeURIComponent(s[1]),label:"Search for "+s[1]};
  const o=t.match(/^open (youtube|google|whatsapp)$/i);
  return o?{url:SITES[o[1].toLowerCase()],label:"Open "+o[1]}:null;
}
function speak(text){
  if(!window.speechSynthesis) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}
function processCommand(text, spoken) {
  if (!text.trim()) return;
  addMessage(text,"user");
  const link=linkFor(text);
  const answer=link?"Tap the link to continue.":reply(text);
  addMessage(answer,"assistant");
  if(link){
    const a=document.createElement("a");
    a.href=link.url;a.target="_blank";a.rel="noopener";a.textContent=link.label;
    chat.lastElementChild.lastElementChild.append(a);chat.scrollTop=chat.scrollHeight;
  }
  if(spoken) speak(answer);
}
$("commandForm").addEventListener("submit",e=>{e.preventDefault();processCommand(input.value);input.value="";});
$("clearButton").addEventListener("click",()=>{store.save([]);chat.innerHTML="";addMessage("Conversation cleared on this device.");});

function setVoiceState(state,hint) {
  $("voiceState").textContent=state;
  $("voiceHint").textContent=hint;
  $("micButton").classList.toggle("listening",listening);
}
function stopListening() {
  listening=false;waitingForCommand=false;
  if(recognition){try{recognition.stop();}catch(e){}}
  setVoiceState("VOICE SYSTEM STANDBY","Tap the microphone to listen again.");
}
function startListening() {
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){
    setVoiceState("VOICE NOT SUPPORTED","This browser does not expose speech recognition. Use the text box for now.");
    return;
  }
  recognition=new SpeechRecognition();
  recognition.lang="en-ZA";
  recognition.continuous=true;
  recognition.interimResults=true;
  recognition.onstart=()=>{listening=true;setVoiceState("LISTENING FOR WAKE PHRASE","Say “Hey Melithius”. Keep this page open.");};
  recognition.onresult=(event)=>{
    for(let i=event.resultIndex;i<event.results.length;i++){
      if(!event.results[i].isFinal) continue;
      if(window.speechSynthesis&&speechSynthesis.speaking) continue;
      const said=event.results[i][0].transcript.trim();
      const lower=said.toLowerCase();
      if(!waitingForCommand && lower.includes(WAKE)){
        waitingForCommand=true;
        const rest=said.slice(lower.indexOf(WAKE)+WAKE.length).trim();
        setVoiceState("WAKE PHRASE HEARD","Wake phrase detected. This prototype has not verified who is speaking.");
        if(rest) {processCommand(rest,true);waitingForCommand=false;setVoiceState("LISTENING FOR WAKE PHRASE","Say “Hey Melithius” for another command.");}
        else {setVoiceState("READY FOR COMMAND","Now say your command. Speaker identity is not yet verified.");}
      } else if(waitingForCommand) {
        processCommand(said,true);waitingForCommand=false;
        setVoiceState("LISTENING FOR WAKE PHRASE","Say “Hey Melithius” for another command.");
      }
    }
  };
  recognition.onerror=(e)=>{if(["not-allowed","service-not-allowed","audio-capture","network"].includes(e.error))listening=false;setVoiceState("VOICE ERROR",`Speech recognition issue: ${e.error}. You can still type commands.`);};
  recognition.onend=()=>{if(listening){try{recognition.start();}catch(e){listening=false;setVoiceState("VOICE SYSTEM STANDBY","Listening stopped. Tap the microphone to restart.");}}};
  try{recognition.start();}catch(e){setVoiceState("VOICE SYSTEM STANDBY","Could not start microphone. Check browser permission.");}
}
$("micButton").addEventListener("click",()=>{if(listening)stopListening();else startListening();});
function updateNetwork(){const online=navigator.onLine;$("networkState").textContent=online?"ONLINE":"OFFLINE";$("networkState").previousElementSibling.style.background=online?"#4bd6a0":"#e7b95a";}
window.addEventListener("online",updateNetwork);window.addEventListener("offline",updateNetwork);updateNetwork();
const history=store.load();
if(history.length){chat.innerHTML="";history.forEach(m=>{const row=document.createElement("div");row.className=`message ${m.who}`;const a=document.createElement("span");a.className="avatar";a.textContent=m.who==="assistant"?"M":"YOU";const b=document.createElement("div");const n=document.createElement("b");n.textContent=m.who==="assistant"?"Melithius AI":"You";const p=document.createElement("p");p.textContent=m.text;b.append(n,p);row.append(a,b);chat.append(row);});}
if(!navigator.onLine)setVoiceState("OFFLINE MODE","The interface is available. Voice and AI services may be unavailable offline.");

if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
