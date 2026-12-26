'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowLeft,ArrowRight,MessageCircle} from 'lucide-react';
import {isCourseChatStartCommand} from '@/lib/app/course-chat.mjs';
import styles from './course-chat.module.css';

const copy={
 ru:{title:'Тесты',detail:'Следующий тест из вашего набора',back:'К курсам',next:'Предлагаю пройти следующий тест:',guest:'Войдите, чтобы продолжить свой набор.',none:'Сейчас нет подтверждённого следующего теста. Выберите тесты в своём кабинете.',checking:'Проверяю ваш набор…',error:'Не удалось подтвердить следующий тест. Обновите набор.',open:'Пройти тест',overview:'Открыть мои тесты',input:'Ваш ответ',placeholder:'Напишите «пройти»',send:'Отправить',hint:'Напишите «пройти» или нажмите «Пройти тест».',retry:'Обновить'},
 en:{title:'Tests',detail:'Your next saved assessment',back:'Back to courses',next:'Here is your next assessment:',guest:'Sign in to continue your saved tests.',none:'There is no confirmed next test. Choose your tests in your account.',checking:'Checking your saved tests…',error:'Your next test could not be verified. Refresh the plan.',open:'Start test',overview:'Open my tests',input:'Your reply',placeholder:'Type “start”',send:'Send',hint:'Type “start” or select “Start test”.',retry:'Refresh'},
 es:{title:'Pruebas',detail:'La siguiente prueba de tu lista',back:'Volver a los cursos',next:'Esta es tu próxima prueba:',guest:'Inicia sesión para continuar tus pruebas.',none:'No hay una próxima prueba confirmada. Elige tus pruebas en tu cuenta.',checking:'Comprobando tus pruebas guardadas…',error:'No se pudo verificar tu próxima prueba. Actualiza tu lista.',open:'Iniciar prueba',overview:'Abrir mis pruebas',input:'Tu respuesta',placeholder:'Escribe “empezar”',send:'Enviar',hint:'Escribe “empezar” o selecciona “Iniciar prueba”.',retry:'Actualizar'}
};
const photo='/images/holistic-house/course-start-heron.webp';

function Photo(){
 // Same optimized image as the existing tests landing.
 // eslint-disable-next-line @next/next/no-img-element
 return <img className={styles.photo} src={photo} width={72} height={62} alt="" loading="lazy" decoding="async"/>;
}
export function TestChatCard({locale,onOpen}){
 const t=copy[locale]||copy.en;
 return <button className={styles.row} type="button" data-course-chat-open="tests" aria-label={t.title+' · '+t.detail} onClick={onOpen}>
  <Photo/><span><strong>{t.title}</strong><small>{t.detail}</small></span><MessageCircle size={19} aria-hidden="true"/>
 </button>;
}
export default function TestCourseChat({locale,accountId,onBack}){
 const t=copy[locale]||copy.en, router=useRouter();
 const [result,setResult]=useState(null),[generation,refresh]=useState(0),[input,setInput]=useState(''),[hint,setHint]=useState(false),[busy,setBusy]=useState(false);
 const lifecycle=useRef(null), launch=useRef(null);
 useEffect(()=>{
  if(!accountId)return;
  let reading=null, channel=null,closed=false;
  function clear(){reading?.abort();reading=null;launch.current?.abort();launch.current=null;setResult(null);setInput('');setHint(false);setBusy(false);}
  function read(){
   if(closed||reading||document.visibilityState==='hidden')return;
   const op=new AbortController();reading=op;
   import('@/lib/app/test-chat-progress').then(({loadTestChatSelection})=>op.signal.aborted?null:loadTestChatSelection({accountId,locale,signal:op.signal}))
    .then(selection=>{if(reading===op&&!op.signal.aborted)setResult({accountId,locale,generation,selection});})
    .catch(()=>{if(reading===op&&!op.signal.aborted)setResult({accountId,locale,generation,error:true});});
  }
  const visibility=()=>document.visibilityState==='hidden'?clear():read();
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out'||e.data==='account-changed'){closed=true;clear();}}}catch{}
  const token={accountId,locale,valid:()=>!closed&&document.visibilityState!=='hidden'};
  lifecycle.current=token;
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',clear);window.addEventListener('pageshow',read);read();
  return ()=>{
   closed=true;reading?.abort();launch.current?.abort();launch.current=null;channel?.close();
   if(lifecycle.current===token)lifecycle.current=null;
   document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('pagehide',clear);window.removeEventListener('pageshow',read);
  };
 },[accountId,locale,generation]);
 const current=result?.accountId===accountId&&result?.locale===locale&&result?.generation===generation?result:null;
 const selection=current?.selection;
 async function start(){
  const scope=lifecycle.current;
  if(!selection||launch.current||scope?.accountId!==accountId||scope.locale!==locale||!scope.valid())return;
  const op=new AbortController();launch.current=op;
  setBusy(true);setHint(false);setInput('');
  let committed=false;
  try{
   const {startTestChatSelection}=await import('@/lib/app/test-chat-progress');
   if(launch.current!==op||op.signal.aborted||!scope.valid())return;
   const href=await startTestChatSelection({selection,accountId,locale,signal:op.signal});
   if(launch.current!==op||op.signal.aborted||!scope.valid())return;
   if(!href)throw Error('TEST_CHAT_UNAVAILABLE');
   router.push(href);committed=true;
  }catch{
   if(launch.current===op&&!op.signal.aborted&&scope.valid())setResult({accountId,locale,generation,error:true});
  }finally{
   if(launch.current===op&&!committed){launch.current=null;setBusy(false);}
  }
 }
 function submit(e){e.preventDefault();if(!selection||busy)return;if(!isCourseChatStartCommand(input,locale)){setHint(true);return;}void start();}
 return <article className={styles.thread} data-course-chat-thread="tests" aria-label={t.title}>
  <button type="button" className={styles.back} onClick={onBack}><ArrowLeft size={18} aria-hidden="true"/>{t.back}</button>
  <div className={styles.header}><Photo/><div><strong>{t.title}</strong><small>{t.detail}</small></div></div>
  <div className={styles.bubble} aria-live="polite">
   {selection?<><p>{t.next}</p><strong>{selection.title}</strong></>:<p>{!accountId?t.guest:!current?t.checking:current.error?t.error:t.none}</p>}
   {current?.error&&<button type="button" className={styles.back} onClick={()=>refresh(x=>x+1)}>{t.retry}</button>}
  </div>
  {selection?<><button type="button" className={styles.primary} data-course-chat-test-start disabled={busy} onClick={()=>void start()}>{t.open}<ArrowRight size={17} aria-hidden="true"/></button>
   <form className={styles.form} onSubmit={submit}><input aria-label={t.input} maxLength={120} value={input}
    onChange={e=>{setInput(e.currentTarget.value);setHint(false)}} placeholder={t.placeholder} autoComplete="off"/>
    <button type="submit" disabled={busy||!input.trim()}>{t.send}</button></form>
   {hint&&<p role="status" className={styles.hint}>{t.hint}</p>}
  </>:(!accountId||current)&&<Link href={'/'+locale+(accountId?'/app/tests':'/tests')} prefetch={false} className={styles.back}>{t.overview}<ArrowRight size={16} aria-hidden="true"/></Link>}
 </article>;
}
