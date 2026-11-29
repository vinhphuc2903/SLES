import type {Page} from '@playwright/test'
import {mockManagement,managementLong} from './management-fixture'
export async function classroomFixture(page:Page,role:'ADMIN'|'TEACHER',readable=false){
 const label=readable?'Nguyễn Minh Anh':managementLong
 const base=await mockManagement(page,role,readable)
 const state={years:[{id:'year',name:'2026–2027',startDate:'2026-09-01',endDate:'2027-06-01',status:'Active'}],rooms:[{id:'room',teacherId:'actor',academicYearId:'year',academicYearName:'2026–2027',gradeId:'grade',gradeName:'Khối 10',name:readable?'10A1': '10A '+managementLong,description:'Mô tả '+label,status:'Active',studentCount:1},{id:'target',teacherId:'actor',academicYearId:'year',academicYearName:'2026–2027',gradeId:'grade',gradeName:'Khối 10',name:'10B',description:'',status:'Active',studentCount:0}],members:[{studentId:'student-1',username:'student-1',fullName:label,enrolledAt:'2026-11-26T00:00:00Z',removedAt:null}],calls:[] as {path:string;method:string;body:Record<string,unknown>}[]}
 await page.route(url=>url.pathname.startsWith('/api/')&&(url.pathname.includes('academic-years')||url.pathname.includes('/classrooms')||url.pathname.includes('/students/import')),async route=>{
  const req=route.request(),u=new URL(req.url()),path=u.pathname,method=req.method(),body=req.headers()['content-type']?.includes('application/json')?req.postDataJSON()??{}:{}
  state.calls.push({path,method,body});const ok=(data:unknown)=>route.fulfill({json:data});const paged=(items:unknown[],totalCount=items.length)=>ok({items,page:Number(u.searchParams.get('page')??1),pageSize:20,totalCount})
  const batch=()=>ok({requestedCount:1,successCount:1,failedCount:0,results:[]})
  if(path.endsWith('/academic-years/grades'))return ok([{id:'grade',name:'Khối 10'}])
  if(path==='/api/academic-years')return paged(state.years)
  if(path.startsWith('/api/admin/academic-years')){if(method==='POST'){state.years.push({id:'created-year',status:'Active',...body});return ok(state.years.at(-1))}const y=state.years.find(y=>y.id===path.split('/')[4])!;Object.assign(y,body);return ok(y)}
  if(path.endsWith('/students/import/preview'))return ok({token:'preview',totalRows:2,validRows:1,invalidRows:1,rows:[{row:2,username:'imported',fullName:managementLong,grade:'10',classroom:'',errors:[]},{row:3,username:'bad',fullName:managementLong,grade:'99',classroom:'',errors:['Lỗi dài '+managementLong]}]})
  if(path.endsWith('/students/import/confirm'))return ok({createdCount:1,failedCount:1,rows:[{row:2,username:'imported',success:true,temporaryPassword:'Synthetic-once-123!',errors:[]},{row:3,username:'bad',success:false,errors:['Khối không hợp lệ']}]})
  if(path.includes('/exams/')&&path.includes('/classrooms/'))return path.endsWith('/preview')?ok({totalCount:1,eligibleCount:1}):batch()
  if(path.endsWith('/classrooms/statistics'))return ok({total:2,active:2,enrollments:1})
  if(path.endsWith('/classrooms')){
   if(method==='POST'){const r={...state.rooms[0]!,...body,id:'created-room'};state.rooms.push(r);return ok(r)}
   const search=u.searchParams.get('search');return paged(state.rooms.filter(r=>!search||r.name.includes(search)),u.searchParams.get('pageSize')==='100'?state.rooms.length:21)
  }
  if(path.endsWith('/bulk-archive')){for(const r of state.rooms)if(body.ids.includes(r.id))r.status='Archived';return batch()}
  const room=state.rooms.find(r=>r.id===path.split('/')[4])!
  if(path.endsWith('/eligible-students'))return paged([{studentId:'student-2',username:'student-2',fullName:managementLong,enrolledAt:null,removedAt:null}])
  if(path.endsWith('/students'))return paged(state.members)
  if(path.includes('/students/bulk-'))return batch()
  if(path.endsWith('/archive')){room.status='Archived';return batch()}
  if(method==='PUT')Object.assign(room,body)
  return ok(room)
 })
 return {base,state}
}
