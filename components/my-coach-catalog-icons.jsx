// Exact paths from lucide-react 0.511.0 (ISC). Keep repeated catalog artwork
// once in the document instead of duplicating paths and stroke defaults.
// These three groups belong only to MyCoachCatalog, never a remote SVG file.
// Keep one viewport on the outer SVG: a nested symbol viewport changes WebKit
// subpixel rasterization when a responsive rule makes an icon non-square.
const prefix='hh-my-coach-icon-';

export function MyCoachCatalogIconDefs(){
  return <svg width="0" height="0" aria-hidden="true" focusable="false" style={{position:'absolute',overflow:'hidden',pointerEvents:'none'}}>
    <defs>
      <g id={prefix+'arrow-right'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
      </g>
      <g id={prefix+'heart'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
      </g>
      <g id={prefix+'sparkles'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
        <path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>
      </g>
    </defs>
  </svg>;
}

function CatalogIcon({name,size=24,fill='none',strokeWidth=2,className='',...props}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} strokeWidth={strokeWidth}
    className={'lucide lucide-'+name+(className?' '+className:'')} {...props}><use href={'#'+prefix+name}/></svg>;
}
export function ArrowRight(props){return <CatalogIcon name="arrow-right" {...props}/>;}
export function Heart(props){return <CatalogIcon name="heart" {...props}/>;}
export function Sparkles(props){return <CatalogIcon name="sparkles" {...props}/>;}
