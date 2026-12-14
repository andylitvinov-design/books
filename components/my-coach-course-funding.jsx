'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {validPaidWalletQuote,paidWalletAmount,paidWalletPaymentUrl,paidWalletOrderView,paidWalletOrderTerminal} from '@/lib/coaching/scenario-modules/paid-course-entry-funding.mjs'
import styles from './my-coach-course-purchase-modal.module.css'
import payment from './my-coach-payment-card.module.css'
const copy={
 ru:{balance:'Баланс кошелька',required:'Стоимость курса',topup:'Пополнить на',choose:'Не хватает средств для продолжения. Пополните кошелёк, затем мы проверим доступ без повторного знакомства.',pay:'Подготовить оплату',open:'Открыть защищённую оплату',card:'Карта · Square',receipt:'Номер транзакции PayPal',report:'Отправить на проверку',check:'Проверить оплату и продолжить',pending:'Пополнение ещё не подтверждено. Доступ открывается только после серверной проверки.',unavailable:'Оплата недоступна. Проверьте состояние кошелька.',checking:'Проверяем…',verified:'Статус пополнения проверен. Для продолжения может потребоваться дополнительное пополнение.',newOrder:'Подготовить новое пополнение'},
 en:{balance:'Wallet balance',required:'Course price',topup:'Top up',choose:'Your wallet needs more funds to continue. Top it up and we will recheck access without repeating the introduction.',pay:'Prepare payment',open:'Open secure payment',card:'Card · Square',receipt:'PayPal transaction ID',report:'Submit for verification',check:'Verify payment and continue',pending:'Top-up is not confirmed. Access requires server verification.',unavailable:'Payment unavailable. Check your wallet status.',checking:'Checking…',verified:'Top-up status verified. Another top-up may be needed.',newOrder:'Prepare another top-up'},
 es:{balance:'Saldo de la cartera',required:'Precio del curso',topup:'Recargar',choose:'Faltan fondos para continuar. Recarga la cartera y comprobaremos el acceso sin repetir la presentación.',pay:'Preparar pago',open:'Abrir pago seguro',card:'Tarjeta · Square',receipt:'ID de transacción PayPal',report:'Enviar para verificación',check:'Verificar pago y continuar',pending:'La recarga no está confirmada. El acceso requiere verificación del servidor.',unavailable:'Pago no disponible. Comprueba tu cartera.',checking:'Comprobando…',verified:'Estado de recarga comprobado. Puede ser necesaria otra recarga.',newOrder:'Preparar otra recarga'}
}
export default function MyCoachCourseFunding({accountId,locale,attemptId,quote,busy,onRecheck,continuity}){
 const t=copy[locale]||copy.en,valid=validPaidWalletQuote(quote),money=n=>new Intl.NumberFormat(locale,{style:'currency',currency:'CAD'}).format(n/100)
 const [provider,setProvider]=useState(''),[order,setOrder]=useState(null),[receipt,setReceipt]=useState(''),[working,setWorking]=useState(false),[notice,setNotice]=useState('')
 const live=useRef(null),lock=useRef(false),checkLatest=useRef(null),localContinuity=useRef(null)
 const cache=continuity||localContinuity
 const selected=valid&&quote.providers.includes(provider)?provider:quote?.providers?.[0]
 useEffect(()=>{
  const controller=new AbortController();live.current=controller;lock.current=false
  if(cache.current?.accountId!==accountId||cache.current?.attemptId!==attemptId)cache.current={accountId,attemptId,operation:null,order:null,returnPending:false}
  setOrder(cache.current.order);if(cache.current.operation)setProvider(cache.current.operation.provider)
  setReceipt('');setNotice('');setWorking(false)
  return()=>controller.abort()
 },[accountId,attemptId,cache])
 function remember(value){cache.current.order=value;setOrder(value)}
 async function perform(action){
  if(!valid||!accountId||busy||lock.current)return
  const controller=live.current,c=cache.current
  if(!controller||controller.signal.aborted||c?.accountId!==accountId||c?.attemptId!==attemptId)return
  lock.current=true;setWorking(true);setNotice('')
  if(action==='check')c.returnPending=false
  const call=(path,body)=>appFetch('wallet/'+path,body,'POST',{accountId,signal:controller.signal})
  try{
   if(action==='create'){
    if(c.order||!selected)return
    // Preserve the operation even on a lost create response. A changed quote
    // or method is not permission to create another pending top-up.
    const op=c.operation||{provider:selected,amountMinor:quote.topupMinor,id:crypto.randomUUID()}
    if(op.provider!==selected||op.amountMinor!==quote.topupMinor){setNotice(t.pending);return}
    c.operation=op
    const result=await call('create',{operationId:op.id,amount:paidWalletAmount(op.amountMinor),provider:op.provider,locale:locale==='es'?'en':locale})
    const verified=paidWalletOrderView(result?.topup,{provider:op.provider,amountMinor:op.amountMinor})
    if(!verified)throw Error('WALLET_RECEIPT_INVALID')
    const url=['pending','checkout_ready'].includes(verified.status)?paidWalletPaymentUrl(op.provider,result?.redirectUrl,op.amountMinor):null
    if(controller.signal.aborted)return
    remember({...verified,url:url||null});if(!url)setNotice(t.pending)
   }else{
    const before=c.order
    if(action==='report'){
     if(before?.provider!=='paypal_personal'||before.status!=='pending'||!receipt.trim())return
     const result=await call('report',{topupId:before.id,transactionId:receipt.trim()})
     const verified=paidWalletOrderView(result?.topup,before)
     if(!verified)throw Error('WALLET_RECEIPT_INVALID')
     if(controller.signal.aborted)return
     remember({...verified,url:null});setReceipt('')
    }else if(before?.provider==='square_api'&&!paidWalletOrderTerminal(before.status)){
     try{await call('refresh',{topupId:before.id})}catch{}
    }
    if(controller.signal.aborted)return
    // Read back the existing wallet record. A browser redirect or reported
    // PayPal transaction is never a credited receipt.
    if(c.order){
     try{
      const wallet=await appFetch('wallet/status',null,'GET',{accountId,signal:controller.signal})
      const verified=wallet?.enabled===true&&wallet.currency==='CAD'&&Array.isArray(wallet.topups)?paidWalletOrderView(wallet.topups.find(row=>row.id===c.order.id),c.order):null
      if(verified&&!controller.signal.aborted){
       const url=['pending','checkout_ready'].includes(verified.status)?c.order.url:null
       remember({...verified,url})
      }
     }catch{}
    }
    if(!controller.signal.aborted){setNotice(paidWalletOrderTerminal(c.order?.status)?t.verified:t.pending);await onRecheck()}
   }
  }catch{if(!controller.signal.aborted)setNotice(t.unavailable)}
  finally{if(!controller.signal.aborted){lock.current=false;setWorking(false)}}
 }
 checkLatest.current=()=>{
  if(cache.current?.returnPending&&document.visibilityState==='visible'&&!busy&&!lock.current)void perform('check')
 }
 useEffect(()=>{
  const check=()=>checkLatest.current?.()
  window.addEventListener('focus',check);document.addEventListener('visibilitychange',check)
  return()=>{window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check)}
 },[])
 function newOrder(){
  const c=cache.current
  if(busy||lock.current||!paidWalletOrderTerminal(c?.order?.status))return
  c.order=null;c.operation=null;c.returnPending=false;setOrder(null);setNotice('')
 }
 if(!valid)return null
 const lockedMethod=Boolean(cache.current?.operation)
 return <section className={styles.actions} data-paid-course-funding><p className={styles.coachBubble}>{t.choose}</p><dl className={payment.paymentFacts}><div><dt>{t.balance}</dt><dd>{money(quote.balanceMinor)}</dd></div><div><dt>{t.required}</dt><dd>{money(quote.requiredMinor)}</dd></div><div><dt>{t.topup}</dt><dd>{money(quote.topupMinor)}</dd></div></dl>
 {!order?<><div className={styles.actions}>{quote.providers.map(p=><button key={p} type="button" className={p===selected?styles.pay:styles.details} aria-pressed={p===selected} disabled={busy||working||lockedMethod} onClick={()=>setProvider(p)}>{p==='square_api'?t.card:'PayPal'}</button>)}</div><button type="button" className={payment.primary} disabled={busy||working||!selected} onClick={()=>void perform('create')}>{working?t.checking:t.pay}</button></>:<>{order.url&&<a href={order.url} target="_blank" rel="noopener noreferrer" className={payment.primary} onClick={()=>{if(cache.current)cache.current.returnPending=true}}>{t.open}</a>}{order.provider==='paypal_personal'&&order.status==='pending'&&<form className={styles.fundingReceipt} onSubmit={event=>{event.preventDefault();void perform('report')}}><label>{t.receipt}<input value={receipt} onChange={e=>setReceipt(e.target.value)} maxLength={80} required autoComplete="off"/></label><button type="submit" className={styles.details} disabled={busy||working||!receipt.trim()}>{t.report}</button></form>}{paidWalletOrderTerminal(order.status)&&<button type="button" className={styles.details} disabled={busy||working} onClick={newOrder}>{t.newOrder}</button>}</>}
 <button type="button" className={styles.details} disabled={busy||working} onClick={()=>void perform('check')}>{busy||working?t.checking:t.check}</button>{notice&&<p role="status" className={styles.notice}>{notice}</p>}</section>
}
