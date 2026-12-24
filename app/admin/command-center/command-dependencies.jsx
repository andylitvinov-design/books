import Link from 'next/link';
import styles from './command-center-mobile.module.css';

const messages={
 ru:{back:'К задачам',title:'Зависимости задач',note:'Предпросмотр. Ничего не запускается.',open:'Можно рассмотреть',blocked:'Почему задачи ждут',unknown:'Недостаточно данных для плана',empty:'Нет задач в этой группе',unnamed:'Задача',waiting:'Нет подтверждения по зависимости',failed:'Предыдущая задача не завершилась',state:'Текущий статус не допускает запуск',retry:'Срок повторной попытки ещё не наступил',held:'Ресурс занят',budget:'Бюджет не подтверждён',liveRequired:'Нужна проверка работы на сайте',verifiedRequired:'Нужен проверенный результат',impact:'Зависящих задач'},
 en:{back:'Back to tasks',title:'Task dependencies',note:'Preview only. Nothing is started.',open:'Candidates to review',blocked:'Why tasks are waiting',unknown:'Not enough data for a plan',empty:'No tasks in this group',unnamed:'Task',waiting:'Dependency evidence pending',failed:'A prerequisite failed',state:'Task state is not eligible',retry:'Retry is not due',held:'Resource is in use',budget:'Budget is not confirmed',liveRequired:'Functional proof required',verifiedRequired:'Verified result required',impact:'Dependent tasks'},
 es:{back:'Volver a las tareas',title:'Dependencias de tareas',note:'Vista previa. No se inicia ninguna tarea.',open:'Tareas para revisar',blocked:'Por qué esperan las tareas',unknown:'No hay datos suficientes para un plan',empty:'No hay tareas en este grupo',unnamed:'Tarea',waiting:'Falta verificar una dependencia',failed:'Una dependencia falló',state:'El estado no permite continuar',retry:'El reintento aún no procede',held:'El recurso está ocupado',budget:'No se ha confirmado el presupuesto',liveRequired:'Se requiere prueba de funcionamiento',verifiedRequired:'Se requiere un resultado verificado',impact:'Tareas dependientes'},
};
const reasonKey={WAITING_DEPENDENCY_EVIDENCE:'waiting',FAILED_DEPENDENCY:'failed',STATE_NOT_READY:'state',RETRY_NOT_DUE:'retry',RESOURCE_HELD:'held',BUDGET_NOT_AVAILABLE:'budget'};

/** @param {{ lang: string, preview: any, tasks: { id: string, title: string }[] }} props */
export function CommandDependencies({lang,preview,tasks}){
 const t=messages[lang]??messages.en;
 const names=new Map(tasks.map(task=>[task.id, task.title]));
 const label=id=>names.get(id)??t.unnamed;
 // Counts describe the full bounded plan; displayed rows are capped for mobile.
 const groups=preview?.status==='planned' ? [
  {title:t.open,rows:preview.ready}, {title:t.blocked,rows:preview.blocked},
 ] : null;
 return <main className={styles.app} lang={lang} data-commander-dependency-preview>
  <div className={styles.main}>
   <p><Link href="/admin/command-center" prefetch={false}>← {t.back}</Link></p>
   <h1>{t.title}</h1><p className={styles.muted}>{t.note}</p>
   {!groups ? <p role="status">{t.unknown}</p> : groups.map(({title,rows})=><section className={styles.panel} key={title}>
    <h2>{title} ({rows.length})</h2>
    {rows.length===0 ? <p>{t.empty}</p>:<ol>{rows.slice(0,12).map(({id,reason,dependencies,dependencyRequirements,impact})=><li key={id}>
     <strong>{label(id)}</strong>
     {Number.isInteger(impact)&&impact>0&&<p>{t.impact}: {impact}</p>}
     {reason&&<p>{t[reasonKey[reason]]??t.unknown}</p>}
     {dependencies?.length>0&&<ul>{dependencies.slice(0,4).map(id=><li key={id}>{label(id)}{dependencyRequirements?.[id]==='live'?' · '+t.liveRequired:dependencyRequirements?.[id]==='verified'?' · '+t.verifiedRequired:null}</li>)}</ul>}
    </li>)}</ol>}
   </section>)}
  </div>
 </main>;
}
