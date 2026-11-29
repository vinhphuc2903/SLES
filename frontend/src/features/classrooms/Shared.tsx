import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { apiClient } from '@/lib/api/apiClient'
import { message, type Batch } from './api'
export function Result({value}:{value:Batch|null}){return value&&<section role="status" className="space-y-2 rounded-xl border p-3 [overflow-wrap:anywhere]">Thành công: {value.successCount} · Bỏ qua: {value.skippedCount??0} · Thất bại: {value.errorCount??value.failedCount}{value.results.filter(r=>!r.success).map(r=><p key={r.id}>{r.message??'Không đủ điều kiện.'}</p>)}</section>}
export function Action({label,path,body,disabled=false,onDone,description}:{label:string;path:string;body:unknown;disabled?:boolean;onDone?:(value:Batch)=>void;description?:string}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');const client=useQueryClient();const lock=useRef(false)
 async function submit(){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const {data}=await apiClient.post<Batch>(path,body);await client.invalidateQueries();onDone?.(data);setOpen(false)}catch(e){setError(message(e))}finally{lock.current=false;setBusy(false)}}
 return <><Button disabled={disabled} variant="secondary" onClick={()=>setOpen(true)}>{label}</Button>{error&&<p role="alert">{error}</p>}<ConfirmationDialog open={open} title={label+'?'} description={description??'Xác nhận thao tác với các bản ghi đã chọn. Tài khoản và lịch sử học tập được giữ nguyên.'} busy={busy} onCancel={()=>setOpen(false)} onConfirm={()=>void submit()}/></>
}
export function Check({label,checked,onChange}:{label:string;checked:boolean;onChange:(checked:boolean)=>void}){return <label className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center"><input className="size-5" type="checkbox" aria-label={label} checked={checked} onChange={e=>onChange(e.target.checked)}/></label>}
export function Feedback({pending,error,retry}:{pending:boolean;error:unknown;retry:()=>void}){return pending?<p role="status">Đang tải dữ liệu…</p>:error?<div role="alert">{message(error)}<Button onClick={retry}>Thử lại</Button></div>:null}

export function ChoiceMore({query,label}:{query:{hasNextPage:boolean;isFetchingNextPage:boolean;fetchNextPage:()=>unknown;isError:boolean;refetch:()=>unknown};label:string}){return query.isError?<Button variant="ghost" onClick={()=>void query.refetch()}>Thử tải lại {label}</Button>:query.hasNextPage?<Button variant="ghost" loading={query.isFetchingNextPage} onClick={()=>void query.fetchNextPage()}>Tải thêm {label}</Button>:null}
