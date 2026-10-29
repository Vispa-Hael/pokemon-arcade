// Optional legacy progress import; normal launches open the local app directly.
if(location.protocol==='file:'&&new URLSearchParams(location.search).has('migrate')){
 const keys=['pokemon-chess-puzzles','pokemon-chess-badges','pokemon-chess-session','pokemon-chess-camera','pokemon-chess-duel-style'];
 const progress={};for(const key of keys){try{const value=localStorage.getItem(key);if(value)progress[key]=value}catch{}}
 (async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);try{const health=await(await fetch('http://127.0.0.1:41782/health',{signal:controller.signal})).json();await fetch('http://127.0.0.1:41782/migrate',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','X-Migration-Token':health.migrationToken},body:JSON.stringify(progress)})}catch{}finally{clearTimeout(timer);location.replace('http://127.0.0.1:41782/')}})();
}
