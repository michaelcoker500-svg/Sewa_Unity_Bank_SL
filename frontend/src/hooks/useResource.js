import { useCallback, useEffect, useState } from 'react';
export function useResource(load) {
  const [revision,setRevision]=useState(0);
  const [result,setResult]=useState({load:null,revision:-1,data:null,error:''});
  const reload=useCallback(()=>setRevision(value=>value+1),[]);
  useEffect(()=>{
    let active=true;
    Promise.resolve().then(load).then(data=>{if(active)setResult({load,revision,data,error:''});})
      .catch(error=>{if(active)setResult({load,revision,data:null,error:error.message});});
    return ()=>{active=false;};
  },[load,revision]);
  const loading=result.load!==load || result.revision!==revision;
  return {data:loading?null:result.data,error:loading?'':result.error,loading,reload};
}
