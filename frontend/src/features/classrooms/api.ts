import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/apiClient'
import { useAuth } from '@/features/auth/hooks/useCurrentUser'
export interface Page<T> { items:T[]; totalCount:number; page:number; pageSize:number }
export interface Year { id:string; name:string; startDate:string; endDate:string; status:string }
export interface Room { id:string; teacherId:string; name:string; description:string|null; academicYearId:string; academicYearName:string; gradeId:string; gradeName:string; status:string; studentCount:number }
export interface Member { studentId:string; username:string; fullName:string; enrolledAt:string|null; removedAt:string|null }
export interface Batch { requestedCount:number; successCount:number; failedCount:number; skippedCount?:number; errorCount?:number; results:{id:string;success:boolean;message?:string}[] }
export const control='mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-xl border border-slate-300 bg-white p-3 text-base'
export function useData<T>(path:string, params:Record<string,unknown>={}, enabled=true){const {user}=useAuth();return useQuery({queryKey:['classrooms',user?.id,path,params],queryFn:async({signal})=>(await apiClient.get<T>(path,{params,signal})).data,enabled:enabled&&!!user})}
export function useChoices<T>(path:string, enabled=true){const {user}=useAuth();return useQuery({queryKey:['classrooms',user?.id,'choices',path],enabled:enabled&&!!user,queryFn:async({signal})=>{const items:T[]=[];for(let page=1;;page++){const {data}=await apiClient.get<Page<T>>(path,{params:{page,pageSize:100},signal});items.push(...data.items);if(items.length>=data.totalCount||!data.items.length)return items}}})}
export function message(error:unknown){const e=error as {response?:{data?:{error?:{message?:string}}}};return e.response?.data?.error?.message??'Không thực hiện được. Tải lại dữ liệu rồi thử lại.'}
