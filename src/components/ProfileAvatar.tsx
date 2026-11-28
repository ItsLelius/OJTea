/** Stable, original illustrated demo avatars. No requests or account data leave the browser. */
const backgrounds = ['#F3C6C1','#D6E9AD','#C8D6F6','#F4D99F','#D8D0F2','#BDE3D9','#EACBE0'];
const skin = ['#F2C69F','#D99A71','#B87550','#F0B491','#9B6145','#E6AB81'];
const hair = ['#292525','#503627','#1F2927','#68442E','#382B36'];
const shirts = ['#286B51','#3E597C','#92604D','#615890','#355D63','#805B2C'];
function hash(value: string) { let result=2166136261; for(let i=0;i<value.length;i++) result=Math.imul(result^value.charCodeAt(i),16777619); return result>>>0; }
export function ProfileAvatar({ id, name, className = '' }: {id?:string;name:string;className?:string}) {
  const n=hash(id||name); const bg=backgrounds[n%backgrounds.length]; const face=skin[(n>>>3)%skin.length]; const h=hair[(n>>>7)%hair.length]; const shirt=shirts[(n>>>12)%shirts.length]; const style=(n>>>16)%4; const glasses=(n>>>21)%3===0;
  return <svg className={`oj-profile-avatar ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <rect width="64" height="64" rx="32" fill={bg}/>
    <path d="M5 64c1-13 11-19 27-19s26 6 27 19" fill={shirt}/>
    {style===1&&<path d="M14 30C9 12 20 5 32 5S55 13 51 34L51 49 13 49Z" fill={h}/>}
    <path d="M26 40h12v10c-3 5-9 5-12 0z" fill={face}/>
    <ellipse cx="15" cy="32" rx="4" ry="6" fill={face}/><ellipse cx="49" cy="32" rx="4" ry="6" fill={face}/>
    <path d="M16 24c0-12 7-17 16-17s16 5 16 17v12c0 10-7 17-16 17s-16-7-16-17z" fill={face}/>
    {style===0?<path d="M15 28C10 12 19 4 32 4s21 8 17 24l-5-12c-6 5-15 7-24 4z" fill={h}/>:style===1?<path d="M14 29C9 13 20 5 32 5s23 11 18 25l-6-12c-5 6-14 10-25 10l-1 5z" fill={h}/>:style===2?<><path d="M15 25c-6-14 6-21 17-21s22 7 17 21l-7-6c-8 1-13-1-18-5l-6 12z" fill={h}/>{[19,25,32,39,45].map((x,i)=><circle key={x} cx={x} cy={10+(i%2)*3} r="6" fill={h}/>)}</>:<path d="M15 28C12 14 20 6 31 6c11 0 21 8 18 22l-6-11c-8 1-15-3-18-6-1 6-5 10-10 17z" fill={h}/>}
    <path d="M21 27q4-3 8 0m6 0q4-3 8 0" stroke={h} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    <circle cx="25" cy="32" r="1.7" fill="#242424"/><circle cx="39" cy="32" r="1.7" fill="#242424"/>
    {glasses&&<g fill="none" stroke="#353330" strokeWidth="1.6"><rect x="19" y="28" width="12" height="9" rx="3"/><rect x="33" y="28" width="12" height="9" rx="3"/><path d="M31 31h2"/></g>}
    <path d="M32 33l-2 5h3" fill="none" stroke="#754C38" strokeWidth="1.1" opacity=".6" strokeLinecap="round"/>
    <path d="M27 42q5 5 10 0" fill="none" stroke="#633C34" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M24 51l8 6 8-6" fill="none" stroke="#FFFFFF" opacity=".55" strokeWidth="2"/>
  </svg>;
}
