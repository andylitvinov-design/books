import {redirect} from 'next/navigation'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {BP01,bp01Readiness,readBP01Balance} from '@/lib/coaching/wavespeed-bp01.mjs'
export const dynamic='force-dynamic'
export const metadata={title:'Carmen BP01 — WaveSpeed',robots:{index:false,follow:false}}
export default async function WaveSpeedBP01(){
 if(!await requireAdminRequest())redirect('/admin/login')
 const ready=bp01Readiness()
 let balance:number|null=null
 let failed=false
 try{balance=await readBP01Balance()}catch{failed=true}
 const enabled=ready&&!failed&&balance!==null&&balance>=.96
 return <main style={{maxWidth:680,margin:'32px auto',padding:20,display:'grid',gap:20}}>
  <h1>Carmen · The Right Step</h1>
  <p>Wan 2.2 Animate · WaveSpeedAI · 12 s · 720p · USD 0.96</p>
  <p>{failed?'WaveSpeed: ключ отсутствует или API пока недоступен.':`WaveSpeed: подключён, баланс USD ${balance?.toFixed(2)}`}</p>
  <p>Стартовый кандидат A02 — проверьте лицо, платье и положение ног.</p>
  {/* Owner-approved candidate is checked byte-for-byte on the server before transfer. */}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img src={BP01.imageUrl} alt="Carmen BP01 A02" width={216} height={384} style={{maxWidth:'100%',height:'auto'}} referrerPolicy="no-referrer"/>
  <form method="post" action="/api/admin/wavespeed-bp01" encType="multipart/form-data" style={{display:'grid',gap:12}}>
   <fieldset disabled={!enabled} style={{display:'grid',gap:12}}>
    <legend>Одна платная генерация</legend>
    <label>Вертикальный MP4, 11.8–12.0 с, без звука, до 3 МБ<input required type="file" name="reference" accept="video/mp4"/></label>
    <p>0–5 с: нерешительные шаги; 5–12 с: свободный танец и улыбка.</p>
    <label><input type="checkbox" name="image" value="yes" required/> Принимаю фото A02</label>
    <label><input type="checkbox" name="motion" value="yes" required/> Проверил движение и весь видеоряд при 1×</label>
    <label><input type="checkbox" name="rights" value="yes" required/> Разрешена передача этих материалов в WaveSpeed и AI-перенос движения; нет данных клиентов.</label>
    <label><input type="checkbox" name="cost" value="96" required/> Подтверждаю один запуск за расчётные USD 0.96 по актуальному тарифу</label>
    <button type="submit">Создать видео Wan</button>
   </fieldset>
  </form>
  <p>После запуска сохраните ID из ответа. При неизвестном результате сначала проверьте History в WaveSpeed; не повторяйте запуск. Готовый исходник требует монтажа и отдельной приёмки.</p>
  <form action="/api/admin/wavespeed-bp01" method="get" style={{display:'grid',gap:8}}><label>Prediction ID<input name="id" required pattern="[A-Za-z0-9_-]{8,128}"/></label><button>Проверить результат</button></form>
  <a href="https://wavespeed.ai/models/wavespeed-ai/wan-2.2/animate">Открыть WaveSpeedAI</a>
 </main>
}
