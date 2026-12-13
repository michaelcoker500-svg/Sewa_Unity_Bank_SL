import { useEffect, useState } from 'react';
export function useCalculation(calculate, inputs) {
  const key=JSON.stringify(inputs);
  const [result,setResult]=useState({key:'',data:null,error:''});
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(()=>{calculate(JSON.parse(key)).then(data=>{if(active)setResult({key,data,error:''});}).catch(error=>{if(active)setResult({key,data:null,error:error.message});});},300);
    return ()=>{active=false;clearTimeout(timer);};
  },[calculate,key]);
  return result.key===key?result:{data:null,error:''};
}
