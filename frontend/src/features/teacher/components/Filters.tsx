import { ClassroomFilterFields } from '@/features/classrooms/StudentExtras'
import { FilterToolbar } from '@/components/ui/FilterToolbar'
import { useGrades, useSubjects } from '../hooks/queries'
import type { Filters as Params } from '../types/contracts'
const selectClass = 'min-h-11 min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 text-sm'
export function Filters({ chapters = false, params, onFilter }: { chapters?: boolean; params: Params; onFilter: (form: HTMLFormElement) => void }) {
  const grades = useGrades()
  return <FilterToolbar key={JSON.stringify(params)} initialActive={Object.entries(params).filter(([k,v])=>!["page","pageSize","search","sortDescending"].includes(k)&&v!==undefined&&(k!=="unassigned"||v!==false)&&v!=="").map(([name])=>({name,label:({gradeId:"Khối lớp",isActive:"Trạng thái",status:"Trạng thái",subjectId:"Môn học",classroomId:"Lớp học",academicYearId:"Năm học",unassigned:"Chưa có lớp"} as Record<string,string>)[name]??name}))} search={<input aria-label="Tìm kiếm" name="search" defaultValue={params.search} placeholder="Tìm tên hoặc tài khoản…" className={selectClass} />} onSubmit={event => { event.preventDefault(); onFilter(event.currentTarget) }}>
    <select aria-label="Lọc khối lớp" name="gradeId" defaultValue={params.gradeId ?? ''} className={selectClass}><option value="">Tất cả khối lớp</option>{grades.data?.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
    {chapters ? <><SubjectFilter selected={params.subjectId} /><select aria-label="Lọc trạng thái" name="status" defaultValue={params.status ?? ''} className={selectClass}><option value="">Tất cả trạng thái</option><option value="Draft">Bản nháp</option><option value="Published">Đã xuất bản</option><option value="Archived">Đã lưu trữ</option></select></> :
      <select aria-label="Lọc trạng thái" name="isActive" defaultValue={params.isActive === undefined ? '' : String(params.isActive)} className={selectClass}><option value="">Tất cả trạng thái</option><option value="true">Đang hoạt động</option><option value="false">Ngừng hoạt động</option></select>}
    {!chapters&&<ClassroomFilterFields classroomId={params.classroomId} academicYearId={params.academicYearId} unassigned={params.unassigned}/>}
    {grades.isError && <button type="button" onClick={() => void grades.refetch()}>Thử tải lại khối lớp</button>}
  </FilterToolbar>
}
function SubjectFilter({ selected }: { selected?: string }) {
  const subjects = useSubjects()
  return <><select aria-label="Lọc môn học" name="subjectId" defaultValue={selected ?? ''} className={selectClass}><option value="">Tất cả môn học</option>{subjects.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>{subjects.isError && <button type="button" onClick={() => void subjects.refetch()}>Thử tải lại môn học</button>}</>
}

