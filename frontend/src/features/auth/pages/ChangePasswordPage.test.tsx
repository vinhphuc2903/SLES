import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../hooks/AuthContext'
import { ProtectedRoute } from '@/app/router/ProtectedRoute'
import { useAuth } from '../hooks/useCurrentUser'
import { ChangePasswordPage } from './ChangePasswordPage'
import * as api from '../api/authApi'
import type { CurrentUser } from '@/types/auth'
vi.mock('../api/authApi', async original => ({...await original<typeof api>(), restoreSession:vi.fn(),changePassword:vi.fn(),login:vi.fn(),logout:vi.fn()}))
const user:CurrentUser={id:'actor',username:'actor',fullName:'Actor',role:'TEACHER',gradeId:null,mustChangePassword:false}
function Profile(){const {user}=useAuth();return <p>Authenticated profile: {user?.role}</p>}
function mount(){const client=new QueryClient({defaultOptions:{queries:{retry:false}}});client.setQueryData(['private-old'],{value:1});render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/change-password']}><AuthProvider><Routes><Route element={<ProtectedRoute/>}><Route path="/change-password" element={<ChangePasswordPage/>}/><Route path="/profile" element={<Profile/>}/></Route><Route path="/login" element={<p>Login destination</p>}/></Routes></AuthProvider></MemoryRouter></QueryClientProvider>);return client}
async function fill(){await screen.findByRole('heading',{name:'Đổi mật khẩu'});for(const [name,value] of [['Mật khẩu hiện tại','Old-fixture-123!'],['Mật khẩu mới','New-fixture-456!'],['Xác nhận mật khẩu mới','New-fixture-456!']])fireEvent.change(screen.getByLabelText(name!,{exact:true}),{target:{value}})}
beforeEach(()=>{vi.clearAllMocks();vi.mocked(api.restoreSession).mockResolvedValue({...user});vi.mocked(api.changePassword).mockResolvedValue();vi.mocked(api.login).mockResolvedValue({...user})})
afterEach(cleanup)
describe('authenticated password change',()=>{
 for(const role of ['TEACHER','ADMIN','STUDENT'] as const)it(`creates a fresh ${role} session after voluntary change`,async()=>{
  vi.mocked(api.restoreSession).mockResolvedValue({...user,role});vi.mocked(api.login).mockResolvedValue({...user,role})
  const client=mount();await fill();fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}))
  await screen.findByText('Authenticated profile: '+role);expect(api.changePassword).toHaveBeenCalledTimes(1);expect(api.login).toHaveBeenCalledTimes(1);expect(client.getQueryData(['private-old'])).toBeUndefined()
 })
 it('keeps forced password change signed out',async()=>{
  vi.mocked(api.restoreSession).mockResolvedValue({...user,mustChangePassword:true});mount();await fill();fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}));await screen.findByText('Login destination');expect(api.login).not.toHaveBeenCalled()
 })
 it('rejects anonymous access',async()=>{vi.mocked(api.restoreSession).mockRejectedValue(new Error('No session'));mount();await screen.findByText('Login destination');expect(screen.queryByRole('heading',{name:'Đổi mật khẩu'})).not.toBeInTheDocument()})
 it('does not retry the change if fresh login fails',async()=>{vi.mocked(api.login).mockRejectedValue(new Error('Offline'));mount();await fill();fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}));await screen.findByText('Login destination');expect(api.changePassword).toHaveBeenCalledTimes(1)})
 it('validates before sending and keeps the form on backend rejection',async()=>{
  vi.mocked(api.changePassword).mockRejectedValue(new Error('Rejected'));mount();await screen.findByRole('heading',{name:'Đổi mật khẩu'});fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}));await screen.findByText('Vui lòng nhập mật khẩu hiện tại.');expect(api.changePassword).not.toHaveBeenCalled();await fill();fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}));await waitFor(()=>expect(api.changePassword).toHaveBeenCalledTimes(1));await waitFor(()=>expect(screen.getByRole('button',{name:'Cập nhật mật khẩu'})).not.toBeDisabled());expect(api.login).not.toHaveBeenCalled();expect(screen.getByRole('heading',{name:'Đổi mật khẩu'})).toBeInTheDocument()
 })
 it('disables duplicate submission and cancellation while changing',async()=>{
  let complete!:()=>void;vi.mocked(api.changePassword).mockImplementation(()=>new Promise<void>(resolve=>{complete=resolve}));mount();await fill();fireEvent.click(screen.getByRole('button',{name:'Cập nhật mật khẩu'}));await waitFor(()=>expect(screen.getByRole('button',{name:'Đang cập nhật...'})).toBeDisabled());expect(screen.getByRole('button',{name:'Hủy'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'Đang cập nhật...'}));expect(api.changePassword).toHaveBeenCalledTimes(1);complete();await screen.findByText('Authenticated profile: TEACHER')
 })
})
