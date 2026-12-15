import '../styles/record-pagination.css';
export function RecordPagination({page,pages,total,onChange}:{page:number;pages:number;total:number;onChange:(page:number)=>void}){
 const start=total?(page-1)*10+1:0,end=Math.min(page*10,total);
 const numbers=Array.from(new Set([1,pages,...Array.from({length:5},(_,i)=>page+i-2).filter(n=>n>=1&&n<=pages)])).sort((a,b)=>a-b);
 return <nav className="record-pagination" aria-label="Paginação das mensalidades"><p role="status">Exibindo {start}–{end} de {total} registros</p><div><button type="button" className="button button-ghost button-small" disabled={page===1} onClick={()=>onChange(page-1)}>Anterior</button>{numbers.map((n,i)=><span key={n}>{i>0&&n>numbers[i-1]+1&&<span aria-hidden="true">…</span>}<button type="button" className="button button-ghost button-small" aria-label={`Página ${n}`} aria-current={page===n?'page':undefined} onClick={()=>onChange(n)}>{n}</button></span>)}<button type="button" className="button button-ghost button-small" disabled={page===pages} onClick={()=>onChange(page+1)}>Próxima</button></div></nav>;
}
