let main = document.querySelector(".main");
let btn = document.querySelector("#talk");
let voice = document.querySelector("#listening");
let statusText = document.querySelector("#status");
let chips = document.querySelectorAll(".chip");
let reply = document.querySelector("#reply");
let replyText = document.querySelector("#reply-text");
let clock = document.querySelector("#clock");

let greeted=false
let listening=false
let currentSpeech=null
let lookupId=0
let more = document.querySelector("#more");
let typeForm = document.querySelector("#type-form");
let typeInput = document.querySelector("#type-input");

function updateClock(){
    clock.innerText=new Date().toLocaleString(undefined,{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})
}
updateClock()
setInterval(updateClock,10000)

function speak(text,onDone){
    let done=false
    let text_speak=null
    function finish(){
        if(done){
            return
        }
        done=true
        if(currentSpeech===text_speak){
            main.classList.remove("is-speaking")
        }
        if(onDone){
            onDone()
        }
    }
    replyText.innerText=text
    reply.hidden=false
    more.hidden=true
    if(!window.speechSynthesis){
        finish()
        return
    }
    window.speechSynthesis.cancel()
    text_speak = new SpeechSynthesisUtterance(text)
    currentSpeech=text_speak
    text_speak.rate=1
    text_speak.pitch=1
    text_speak.volume=1
    text_speak.lang="en-GB"
    text_speak.onstart=()=>{
        greeted=true
        main.classList.add("is-speaking")
    }
    text_speak.onend=finish
    text_speak.onerror=finish
    window.speechSynthesis.speak(text_speak)
    // onend does not fire in every browser, so never wait on it forever
    if(onDone){
        setTimeout(finish,4000)
    }
}

function wishMe(onDone){
    let day=new Date()
    let hours=day.getHours()
    if(hours>=0 && hours<12){
        speak("Good Morning Sir",onDone)
    }
    else if(hours>=12 && hours <16){
        speak("Good afternoon Sir",onDone)
    }else{
        speak("Good Evening Sir",onDone)
    }
}
// browsers that block speech before the first click get the greeting on that click instead
window.addEventListener('load',()=>{
    wishMe()
});

function showButton(){
    main.classList.remove("is-listening")
}

let speechRecognition= window.SpeechRecognition || window.webkitSpeechRecognition
let recognition = speechRecognition ? new speechRecognition() : null

if(recognition){
    recognition.lang="en-GB"
    recognition.onresult=(event)=>{
        let currentIndex=event.resultIndex
        let transcript=event.results[currentIndex][0].transcript
        statusText.innerText=`"${transcript}"`
        takeCommand(transcript.toLowerCase());
    }
    recognition.onend=()=>{
        listening=false
        showButton()
    }
    recognition.onerror=(event)=>{
        if(event.error=="not-allowed" || event.error=="service-not-allowed"){
            statusText.innerText="Microphone access is blocked. Allow it in your browser settings."
        }
        else if(event.error=="no-speech"){
            statusText.innerText="I didn't hear anything. Try again."
        }
    }
}

function startListening(){
    if(listening){
        return
    }
    try{
        recognition.start()
    }catch(error){
        showButton()
        return
    }
    listening=true
    statusText.innerText="Listening..."
    main.classList.add("is-listening")
}

btn.addEventListener("click",()=>{
    if(!recognition){
        statusText.innerText="Voice recognition is not supported in this browser. Try Chrome or Edge."
        return
    }
    if(!greeted){
        greeted=true
        wishMe(startListening)
        return
    }
    startListening()
})
voice.addEventListener("click", ()=>{
    if(recognition){
        recognition.abort()
    }
    statusText.innerText="Click the mic and tell me what you need"
    showButton()
})
typeForm.addEventListener("submit",(event)=>{
    event.preventDefault()
    let text=typeInput.value.trim()
    if(!text){
        return
    }
    if(recognition && listening){
        recognition.abort()
    }
    typeInput.value=""
    statusText.innerText=`"${text}"`
    takeCommand(text.toLowerCase())
})
chips.forEach((chip)=>{
    chip.addEventListener("click",()=>{
        statusText.innerText=`"${chip.innerText}"`
        takeCommand(chip.dataset.command)
    })
})

// whole word match, so "time" does not trigger on "sometimes"
function has(message,phrase){
    return new RegExp(`\\b${phrase}\\b`).test(message)
}

function takeCommand(message){
    showButton()
    lookupId++
    if(has(message,"hello")||has(message,"hey")){
        speak("hello sir,what can i help you?")
    }
    else if(has(message,"who are you")){
        speak("I am, Your Virtual Assistant")
    }
    else if(has(message,"thank you")){
        speak("you are very welcome Sir")
    }
    else if(has(message,"open youtube")){
        speak("opening youtube...")
        window.open("https://youtube.com/","_blank")
    }
    else if(has(message,"open google")){
        speak("opening google...")
        window.open("https://google.com/","_blank")
    }
    else if(has(message,"open facebook")){
        speak("opening facebook...")
        window.open("https://facebook.com/","_blank")
    }
    else if(has(message,"open instagram")){
        speak("opening instagram...")
        window.open("https://instagram.com/","_blank")
    }
    else if(has(message,"open calculator")){
        speak("opening calculator..")
        window.open("calculator://")
    }
    else if(has(message,"open whatsapp")){
        speak("opening whatsapp..")
        window.open("whatsapp://")
    }
    else if(has(message,"time")){
        let time=new Date().toLocaleString(undefined,{hour:"numeric",minute:"numeric"})
        speak(time)
    }
    else if(has(message,"date")){
        let date=new Date().toLocaleString(undefined,{day:"numeric",month:"short"})
        speak(date)
    }
    else{
        answerFromWikipedia(message)
    }
}

function showLink(text,url){
    more.innerText=text
    more.href=url
    more.hidden=false
}

// anything that is not a known command: answer with the Wikipedia intro, or fall back to a google search
async function answerFromWikipedia(message){
    let id=lookupId
    let query=message.replace(/\b(mou|shipra|shifra)\b/g,"").replace(/\s+/g," ").trim()
    let topic=query.replace(/^(who|what|where) (is|are|was|were) /,"").replace(/^(tell me about|do you know about|define|search for|search) /,"").trim()
    if(!topic){
        speak("Sorry, I did not catch that")
        return
    }
    let googleUrl=`https://www.google.com/search?q=${encodeURIComponent(query)}`
    let wikiUrl="https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&redirects=1&prop=extracts|pageprops&exintro=1&explaintext=1&exsentences=2&ppprop=disambiguation&gsrsearch=" + encodeURIComponent(topic)

    replyText.innerText="Searching..."
    reply.hidden=false
    more.hidden=true

    let page=null
    try{
        let response=await fetch(wikiUrl)
        let data=await response.json()
        if(data.query && data.query.pages){
            page=Object.values(data.query.pages)[0]
        }
    }catch(error){
        page=null
    }
    // a newer command came in while this one was loading
    if(id!==lookupId){
        return
    }
    if(page && page.extract && !(page.pageprops && "disambiguation" in page.pageprops)){
        speak(page.extract)
        showLink("Read more on Wikipedia",`https://en.wikipedia.org/?curid=${page.pageid}`)
    }else{
        speak("I could not find an answer, so here is a google search for " + query)
        showLink("Search on Google",googleUrl)
        window.open(googleUrl,"_blank")
    }
}
