// Settle an optional catalogue and its dependent links in a single render.
// A failed or slow module must not make the permanent links inaccessible.
// After timeout/unmount a late chunk must never insert content above a live CTA.
export function settleTherapyCatalogue(load, onSettled, {schedule=setTimeout,cancel=clearTimeout}={}) {
  let active=true
  let timer
  const settle=Component=>{
    if(!active)return
    active=false
    cancel(timer)
    onSettled({Component:typeof Component==='function'?Component:null})
  }
  timer=schedule(()=>settle(null),8000)
  Promise.resolve().then(()=>active?load():null).then(settle,()=>settle(null))
  return ()=>{active=false;cancel(timer)}
}
