import { Outlet } from 'react-router-dom'
import GlobalHeader from './GlobalHeader'
import Sidebar from './Sidebar'

export default function AppShell() {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <GlobalHeader />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1440px] px-5 py-4">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
