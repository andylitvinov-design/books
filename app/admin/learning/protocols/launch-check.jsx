'use client'
import {useState} from 'react'

export default function LaunchCheck({catalog,rows}) {
  const [lang,setLang]=useState('ru')
  const [id,setId]=useState(catalog[0]?.id)
  const topic=catalog.find(t=>t.id===id)
  if(!topic)return <p role="status">Нет стандартных сценариев.</p>
  const matches=rows.filter(r=>r.sessionId===id && r.releaseId==='')
  const protocol=matches.length===1?matches[0]:null
  const ready=protocol?.status==='compatible' && Boolean(protocol.publishedVersion)
  return <div style={{maxWidth:'100%',overflowWrap:'anywhere'}}>
    <label>Язык сессии <select value={lang} onChange={e=>setLang(e.target.value)}>
      {['ru','en','es'].map(l=><option key={l} value={l}>{l.toUpperCase()}</option>)}
    </select></label>
    <p><label>Сценарий <select style={{maxWidth:'100%',minHeight:44}} value={id} onChange={e=>setId(e.target.value)}>
      {catalog.map(t=><option key={t.id} value={t.id}>{t.title[lang]}</option>)}
    </select></label></p>
    <p role="status">{ready?'Протокол совместим · '+protocol.publishedVersion:
      'Запуск недоступен · '+(protocol?.status || 'не удалось определить версию протокола')}</p>
    {ready && <>
      <p>Откроется обычная клиентская сессия в новой вкладке. Могут сохраниться ответы и использоваться лимиты аккаунта. Доступ и звук проверяются при запуске.</p>
      {topic.entries.map(({coach,locales})=>{
        const choice=locales[lang]
        return <div key={coach} style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,justifyContent:'space-between',minHeight:48}}>
          <span>{coach} · {choice.voice || 'голос не утверждён'}</span>
          {choice.href && choice.voice ? <a target="_blank" rel="noopener noreferrer" href={choice.href}
            style={{paddingBlock:12}} aria-label={'Открыть · '+coach+' · '+topic.title[lang]}>Открыть сессию</a> : <span>Нет голосового входа</span>}
        </div>
      })}
    </>}
  </div>
}
