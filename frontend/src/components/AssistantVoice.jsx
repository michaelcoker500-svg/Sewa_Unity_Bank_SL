import React, {useEffect, useRef, useState} from 'react';
import {Mic, Square, X} from 'lucide-react';
import {createSpeechInput} from '../services/speech';

export function VoiceInput({disabled, value, onChange, onRecordingChange}) {
  const [state,setState]=useState('idle');
  const [error,setError]=useState('');
  const [enabled,setEnabled]=useState(true);
  const [allowed,setAllowed]=useState(false);
  const before=useRef('');
  const voice=useRef(null);
  const supported=Boolean(window.SpeechRecognition||window.webkitSpeechRecognition);
  useEffect(()=>{
    const controller=createSpeechInput(window,{state:value=>{setState(value);onRecordingChange?.(value!=='idle');},error:setError,transcript:text=>onChange((before.current+' '+text).trim().slice(0,1500))});
    voice.current=controller;return ()=>controller.dispose();
  },[onChange,onRecordingChange]);
  const active=state!=='idle';
  return <div className="space-y-2 text-xs">
    <details><summary className="cursor-pointer">Voice input settings and privacy</summary>
      <label className="block"><input type="checkbox" checked={enabled} onChange={e=>{setEnabled(e.target.checked);if(!e.target.checked)voice.current?.cancel();}}/> Enable optional voice input</label>
      <p>Your browser may send audio to its speech recognition service. BankWise does not store recordings. Do not speak account details, passwords or KYC data.</p>
      <label className="block"><input type="checkbox" checked={allowed} onChange={e=>{setAllowed(e.target.checked);if(!e.target.checked)voice.current?.cancel();}}/> Allow browser speech recognition for this visit</label>
    </details>
    {!supported?<p>Voice input is unavailable in this browser. Please type your question.</p>:<div className="flex flex-wrap gap-2 items-center">
      <button type="button" className="button-secondary" disabled={disabled||!enabled||active||!allowed} onClick={()=>{before.current=value;setError('');voice.current?.start();}}><Mic size={16}/> Speak question</button>
      {active&&<><span role="status">{state==='starting'?'Starting microphone...':'Listening. Your transcript is editable below.'}</span><button type="button" className="button-secondary" onClick={()=>voice.current?.stop()}><Square size={14}/> Stop recording</button><button type="button" className="button-secondary" onClick={()=>{voice.current?.cancel();onChange(before.current);}}><X size={14}/> Cancel recording</button></>}
    </div>}
    {error&&<p role="alert">{error}</p>}
    <p>Speech only fills the input. Review and edit it, then choose Send.</p>
  </div>;
}
