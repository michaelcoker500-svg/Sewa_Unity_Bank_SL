import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechInput,createSpeechOutput} from '../frontend/src/services/speech.js';

test('unsupported speech keeps typing available and never requests a microphone',()=>{
 const voice=createSpeechInput({},{});assert.equal(voice.supported,false);voice.start();
});
test('speech starts only explicitly; transcription, stop and cancellation reject late events',()=>{
 let recognition,starts=0,stops=0,aborts=0;const text=[],states=[];
 class Recognition {constructor(){recognition=this;}start(){starts++;this.onstart();}stop(){stops++;this.onend();}abort(){aborts++;}}
 const voice=createSpeechInput({SpeechRecognition:Recognition},{state:s=>states.push(s),error:()=>{},transcript:t=>text.push(t)});
 assert.equal(starts,0);voice.start();assert.equal(starts,1);voice.start();assert.equal(starts,1);
 recognition.onresult({results:[[{transcript:'What is interest?'}]]});assert.deepEqual(text,['What is interest?']);
 voice.stop();assert.equal(stops,1);assert.equal(states.at(-1),'idle');voice.start();voice.cancel();
 recognition.onresult({results:[[{transcript:'Cancelled secret'}]]});assert.equal(text.length,1);assert.equal(aborts,1);
});
test('microphone permission denial is safe and disposal aborts recording',()=>{
 let recognition,aborted=false;const errors=[];
 class Recognition{constructor(){recognition=this;}start(){}abort(){aborted=true;}}
 const voice=createSpeechInput({webkitSpeechRecognition:Recognition},{state:()=>{},transcript:()=>{},error:e=>errors.push(e)});
 voice.start();recognition.onerror({error:'not-allowed'});assert.match(errors[0],/permission denied/);voice.dispose();assert.equal(aborted,true);
});
test('spoken answers require a local voice, support pause/resume/stop and preserve text',()=>{
 const calls=[],states=[],errors=[];let utterance;
 const synth={getVoices:()=>[{lang:'en-GB',localService:true}],cancel:()=>calls.push('stop'),pause:()=>calls.push('pause'),resume:()=>calls.push('resume'),speak:u=>{utterance=u;u.onstart();}};
 const output=createSpeechOutput({speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}},{state:s=>states.push(s),error:e=>errors.push(e)});
 assert.equal(calls.length,0);output.play('1','Written answer');assert.equal(utterance.text,'Written answer');assert.equal(states.at(-1).id,'1');
 output.pause();output.resume();output.stop();assert.deepEqual(calls,['stop','pause','resume','stop']);assert.equal(states.at(-1),null);assert.deepEqual(errors,[]);
 synth.getVoices=()=>[{lang:'en-GB',localService:false}];output.play('2','Private answer');assert.match(errors[0],/No local/);assert.equal(utterance.text,'Written answer');
});
