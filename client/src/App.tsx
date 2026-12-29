import { Files } from 'lucide-react'
import { NavLink, Route, Routes } from 'react-router-dom'

import { OrdersPage } from './pages/OrdersPage'
import { WorklistPage } from './pages/WorklistPage'
import { TrackPage } from './pages/TrackPage'

export function App() {
  return <>
    <header className="site-header">
      <NavLink to="/" className="brand"><Files size={20} aria-hidden="true" /> PaperTrail</NavLink>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>Orders</NavLink>
        <NavLink to="/worklist">Worklist</NavLink>
        <NavLink to="/track">Track an order</NavLink>
      </nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<OrdersPage />} />
        <Route path="/worklist" element={<WorklistPage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="*" element={<h1>Page not found</h1>} />
      </Routes>
    </main>
  </>
}
