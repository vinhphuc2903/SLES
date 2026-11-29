import {ChoiceMore} from './Shared'
import {useState} from 'react'
import {Button} from '@/components/ui/Button'
import {Card} from '@/components/ui/Card'
import {control,useChoices,type Room,type Batch} from './api'
import {Action,Check,Result} from './Shared'
export function AssignStudents({rows,selectedIds}:{rows:{id:string;username:string;fullName:string}[];selectedIds?:string[]}){const [open,setOpen]=useState(false),[ids,setIds]=useState<string[]>([]),[room,setRoom]=useState(''),[result,setResult]=useState<Batch|null>(null);const rooms=useChoices<Room>('/api/teacher/classrooms',open)
 return <><Button variant="secondary" disabled={!rows.length} onClick={()=>{setOpen(true);setIds(selectedIds??[]);setResult(null)}}>Gán lớp cho học sinh trên trang</Button>{open&&<Card title="Gán học sinh vào lớp"><div className="space-y-3"><p>Chỉ chọn học sinh trên trang hiện tại. Học sinh đã có lớp trong cùng năm cần dùng chuyển lớp.</p><label>Lớp đích<select aria-label="Lớp đích" className={control} value={room} onChange={e=>setRoom(e.target.value)}><option value="">Chọn lớp đích</option>{rooms.data?.filter(c=>c.status==='Active').map(c=><option key={c.id} value={c.id}>{c.name} · {c.academicYearName} · {c.gradeName}</option>)}</select><ChoiceMore query={rooms} label="lớp"/></label>{!selectedIds&&rows.map(s=><div key={s.id} className="flex items-center gap-2"><Check label={'Gán lớp cho '+s.username} checked={ids.includes(s.id)} onChange={v=>setIds(v?[...ids,s.id]:ids.filter(id=>id!==s.id))}/>{s.fullName}</div>)}<Action label="Xác nhận gán lớp" path={'/api/teacher/classrooms/'+room+'/students/bulk-add'} body={{studentIds:ids}} disabled={!room||!ids.length} onDone={r=>{setIds([]);setResult(r)}}/><Result value={result}/></div></Card>}</>
}
