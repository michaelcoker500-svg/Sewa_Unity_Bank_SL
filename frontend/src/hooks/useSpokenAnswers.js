import {useEffect,useRef,useState} from 'react';
import {createSpeechOutput} from '../services/speech';
export function useSpokenAnswers(onError){
 const [playback,setPlayback]=useState(null);
 const controller=useRef(null);
 useEffect(()=>{const output=createSpeechOutput(window,{state:setPlayback,error:onError});controller.current=output;return ()=>output.dispose();},[onError]);
 return {playback,speech:{supported:Boolean(window.speechSynthesis&&window.SpeechSynthesisUtterance),play:(...args)=>controller.current?.play(...args),stop:()=>controller.current?.stop()},
   pause:()=>{controller.current?.pause();setPlayback(p=>p?{...p,paused:true}:p);},resume:()=>{controller.current?.resume();setPlayback(p=>p?{...p,paused:false}:p);}};
}
