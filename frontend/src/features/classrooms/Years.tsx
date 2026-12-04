import {Badge} from '@/components/ui/Badge'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { DataTable } from '@/components/ui/DataTable'
import { Pagination } from '@/components/ui/Pagination'
import { Dialog } from '@/components/ui/Dialog'
import { apiClient } from '@/lib/api/apiClient'
import { control, message, useData, type Page, type Year } from './api'
import { Feedback } from './Shared'
export function AcademicYearsPage(){
 const [page,setPage]=useState(1),[edit,setEdit]=useState<Year|null|undefined>(),[status,setStatus]=useState<Year|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);const client=useQueryClient();const q=useData<Page<Year>>('/api/academic-years',{page,pageSize:20})
 async function toggle(){if(!status||busy)return;setBusy(true);try{await apiClient.patch('/api/admin/academic-years/'+status.id+'/status',{status:status.status==='Active'?'Archived':'Active'});await client.invalidateQueries({queryKey:['classrooms']});setStatus(null)}catch(e){setError(message(e))}finally{setBusy(false)}}
 return <div className="space-y-6"><PageHeader title="Quản lý năm học" actions={<Button onClick={()=>setEdit(null)}>Tạo năm học</Button>}/><Feedback pending={q.isPending} error={q.error} retry={()=>void q.refetch()}/>{q.data&&<><DataTable rows={q.data.items} getRowKey={y=>y.id} columns={[{key:'name',header:'Năm học',render:y=>y.name},{key:'dates',header:'Thời gian',render:y=>y.startDate+' – '+y.endDate},{key:'status',header:'Trạng thái',render:y=><Badge tone={y.status==='Active'?'success':'neutral'}>{y.status==='Active'?'Đang hoạt động':'Đã lưu trữ'}</Badge>},{key:'actions',header:'Thao tác',render:y=><div className="flex flex-wrap gap-2"><Button onClick={()=>setEdit(y)}>Sửa {y.name}</Button><Button variant="secondary" onClick={()=>{setStatus(y);setError('')}}>{y.status==='Active'?'Lưu trữ':'Kích hoạt'} {y.name}</Button></div>}]}/><Pagination {...q.data} onPageChange={setPage}/></>}
 <Dialog open={edit!==undefined} title={edit?'Sửa năm học':'Tạo năm học'} onClose={()=>setEdit(undefined)} busy={busy}>{edit!==undefined&&<YearForm key={edit?.id??'new'} year={edit??undefined} onBusy={setBusy} done={()=>setEdit(undefined)}/>}</Dialog>
 <Dialog open={!!status} title="Đổi trạng thái năm học?" onClose={()=>setStatus(null)} busy={busy}><p>Lưu trữ không xóa lịch sử. Năm học lưu trữ không nhận lớp, enrollment hoặc phân quyền mới.</p>{error&&<p role="alert">{error}</p>}<Button disabled={busy} onClick={()=>setStatus(null)}>Hủy</Button><Button loading={busy} onClick={()=>void toggle()}>Xác nhận trạng thái</Button></Dialog></div>
}
export function YearForm({year,done,onBusy}:{year?:Year;done:()=>void;onBusy?:(value:boolean)=>void}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);const client=useQueryClient()
 return <form className="space-y-4" onSubmit={async e=>{e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget);const body={name:String(f.get('name')).trim(),startDate:String(f.get('startDate')),endDate:String(f.get('endDate'))};if(!body.name||!body.startDate||body.startDate>=body.endDate){setError('Tên và khoảng ngày không hợp lệ.');return}setBusy(true);onBusy?.(true);try{if(year)await apiClient.put('/api/admin/academic-years/'+year.id,body);else await apiClient.post('/api/admin/academic-years',body);await client.invalidateQueries({queryKey:['classrooms']});done()}catch(e){setError(message(e))}finally{setBusy(false);onBusy?.(false)}}}>
 <fieldset disabled={busy} className="space-y-3"><label>Tên năm học<input className={control} name="name" maxLength={100} defaultValue={year?.name}/></label><label>Ngày bắt đầu<input className={control} type="date" name="startDate" defaultValue={year?.startDate}/></label><label>Ngày kết thúc<input className={control} type="date" name="endDate" defaultValue={year?.endDate}/></label></fieldset>{error&&<p role="alert">{error}</p>}<Button loading={busy} type="submit">Lưu năm học</Button></form>
}
