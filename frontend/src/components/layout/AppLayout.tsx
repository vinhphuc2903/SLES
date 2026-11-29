import { useState } from 'react'
import { Outlet } from 'react-router'
import { X } from 'lucide-react'
import { Header } from './Header'
import { Dialog } from '@/components/ui/Dialog'
import { useAuth } from '@/features/auth/hooks/useCurrentUser'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed,setCollapsed]=useState(false)
  return (
    <div className={`app-shell min-h-dvh ${collapsed?'sidebar-collapsed':''} ${user?.role === 'STUDENT' ? 'student-portal' : 'management-portal'}`} >
      <a className="skip-link" href="#main-content">Đến nội dung chính</a><aside className="app-sidebar">
        <Brand />
        <div className="mt-5"><Sidebar /></div>

      </aside>
      <div className="app-content"><Header onMenuClick={() => setMobileOpen(true)} collapsed={collapsed} onCollapse={()=>setCollapsed(!collapsed)} /><main id="main-content" className="app-main"><Outlet /></main></div>
      <Dialog open={mobileOpen} title="Điều hướng di động" onClose={() => setMobileOpen(false)}>
        <div className="flex items-center justify-between"><Brand /><button type="button" aria-label="Đóng điều hướng" onClick={() => setMobileOpen(false)} className="grid size-11 place-items-center rounded-xl hover:bg-slate-100"><X className="size-5" /></button></div>
        <div className="mt-4"><Sidebar onNavigate={() => setMobileOpen(false)} /></div>
      </Dialog>
    </div>
  )
}

function Brand() {
  return <div className="app-brand flex items-center gap-3 px-2"><div className="grid size-10 place-items-center rounded-xl bg-brand-700 text-white "><BookIcon /></div><div><div className="text-lg font-extrabold tracking-tight text-slate-900">SLES</div><div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Smart learning</div></div></div>
}

function BookIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12v16H7a2.5 2.5 0 0 0-2.5 2v-15.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12M8 7h7M8 10h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
}
