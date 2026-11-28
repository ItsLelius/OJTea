import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function usePagination<T>(rows: readonly T[], resetKey = '', pageSize = 6) {
  const [position, setPosition] = useState({ key: resetKey, page: 1 });
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pages, position.key === resetKey ? position.page : 1);
  useEffect(() => { setPosition(old => old.key !== resetKey ? {key:resetKey,page:1} : old.page > pages ? {key:resetKey,page:pages} : old); }, [resetKey,pages]);
  const start = (page - 1) * pageSize;
  return { items: rows.slice(start, start + pageSize), page, pages, total: rows.length, start, end: Math.min(start + pageSize, rows.length), setPage: (next: number) => setPosition({key: resetKey, page: Math.max(1, Math.min(pages,next))}) };
}
export function Pagination({page,pages,total,start,end,setPage}: Omit<ReturnType<typeof usePagination>, 'items'>) {
  if (pages <= 1) return null;
  return <nav className="oj-pagination" aria-label="Results pages"><span className="secondary-text" aria-live="polite">{start+1}–{end} of {total}</span><div className="oj-pagination-actions"><button type="button" className="oj-pagination-button" onClick={()=>setPage(page-1)} disabled={page===1} aria-label="Previous page"><ChevronLeft size={17}/><span>Previous</span></button><span className="oj-pagination-current">{page} / {pages}</span><button type="button" className="oj-pagination-button" onClick={()=>setPage(page+1)} disabled={page===pages} aria-label="Next page"><span>Next</span><ChevronRight size={17}/></button></div></nav>;
}
