(() => {
  const MAIN='https://holistichouse.vercel.app'
  const MONITOR='https://holistic-house-agents-director.vercel.app'
  // The public Holistic House Google entry may only know the original
  // /agents.html redirect. Keep a same-origin, strictly allowlisted return
  // path through its existing signed Supabase callback.
  const REMEMBER='hh.commander.monitor.return.v1';
  function requestedNext(value){
    let saved='';
    try{saved=sessionStorage.getItem(REMEMBER)||'';}catch{}
    return saved==='/project-management-public.html'?saved:safeNext(value);
  }
  function clearRemember(){try{sessionStorage.removeItem(REMEMBER);}catch{}}

  const status=document.getElementById('commander-auth-status')
  let sessionToken='',sessionRefreshToken=''

  function safeNext(value){
    if(typeof value!=='string'||value.length>240)return '/agents.html'
    try{
      const u=new URL(value,MONITOR)
      if(u.origin!==MONITOR||u.hash||u.pathname.includes('//'))return '/agents.html'
      const allowed=new Set(['/','/index.html','/briefing.html','/automations.html','/learning.html','/skills.html','/competitors.html','/agents.html','/pr-monitor.html','/task-editor.html','/chats.html','/projects.html','/memory.html','/ci-errors.html','/project-management-public.html'])
      if(!allowed.has(u.pathname))return '/agents.html'
      if(u.pathname==='/chats.html'){
        const entries=[...u.searchParams.entries()]
        if(entries.length&&!(entries.length===1&&entries[0][0]==='task'&&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entries[0][1])))return '/chats.html'
        return u.pathname+u.search
      }
      return u.pathname
    }catch{return '/agents.html'}
  }

  async function fetchWithTimeout(url,options,label){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
    try{return await fetch(url,{...options,signal:controller.signal})}
    catch(error){
      if(error?.name==='AbortError')throw Error(label+' не ответил за 20 секунд. Повторите проверку.')
      throw error
    }finally{clearTimeout(timer)}
  }

  function retryAction(label,action){
    status.textContent=''
    status.append(document.createTextNode(label+' '))
    const button=document.createElement('button')
    button.type='button';button.className='cc-primary';button.textContent='Повторить проверку'
    button.addEventListener('click',async()=>{
      button.disabled=true
      status.textContent='Проверяю защищённую сессию…'
      try{await action()}catch(error){retryAction(String(error.message||error),action)}
    })
    status.append(button)
  }

  function googleAction(message){
    status.textContent=message+' '
    const link=document.createElement('a')
    link.href=MAIN+'/commander-connect.html?next='+encodeURIComponent(requestedNext(new URLSearchParams(location.search).get('next')||'/agents.html'))
    link.textContent='Использовать текущую сессию';link.className='cc-primary'
    status.append(link)
  }

  async function exchangeToken(next){
    if(!sessionToken)throw Error('Токен входа отсутствует или истёк.')
    const response=await fetchWithTimeout('/api/commander-session',{
      method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({token:sessionToken,refreshToken:sessionRefreshToken})
    },'Подтверждение владельца')
    const data=await response.json().catch(()=>({}))
    if(!response.ok||data.authenticated!==true||data.owner!==true){
      if(response.status===401||response.status===403)sessionToken=''
      throw Error(data.error||'Supabase не подтвердил права владельца.')
    }
    // Keep the token only in this page's memory until the cookie handoff succeeds.
    sessionToken='';sessionRefreshToken=''
    clearRemember()
    location.replace(next)
  }

  async function start(){
    const params=new URLSearchParams(location.search)
    const next=requestedNext(params.get('next')||'/agents.html')
    try{
      const fragment=location.hash.startsWith('#')?location.hash.slice(1):''
      const values=new URLSearchParams(fragment)
      sessionToken=values.get('token')||''
      sessionRefreshToken=values.get('refresh_token')||''
    }catch{}
    // Remove the short-lived bearer from the address bar before any network call.
    history.replaceState(null,'',location.pathname+location.search)

    if(sessionToken){
      if(sessionToken.length<120||sessionToken.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(sessionToken)){
        sessionToken=''
        googleAction('Передача сессии недействительна. Проверьте текущую авторизацию Holistic House.')
        return
      }
      try{await exchangeToken(next)}catch(error){
        const message=String(error.message||error)
        if(!sessionToken)googleAction(message+' Проверьте текущую авторизацию Holistic House.')
        else retryAction(message,()=>exchangeToken(next))
      }
      return
    }

    async function checkExistingSession(){
      const response=await fetchWithTimeout('/api/commander-session',{
        credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}
      },'Проверка защищённой сессии')
      const data=await response.json().catch(()=>({}))
      if(response.ok&&data.authenticated===true&&data.owner===true){clearRemember();location.replace(next);return}
      if(response.status===401&&['OWNER_SESSION_REQUIRED','OWNER_SESSION_EXPIRED'].includes(data.error)){
        googleAction('Подключите существующую сессию Holistic House.');return
      }
      if(response.status===403){status.textContent='Права владельца не подтверждены.';return}
      throw Error('Проверка существующей сессии временно недоступна.')
    }
    try{await checkExistingSession()}catch(error){retryAction(String(error.message||error),checkExistingSession)}
  }

  start().catch(error=>retryAction(String(error.message||error),start))
})()
