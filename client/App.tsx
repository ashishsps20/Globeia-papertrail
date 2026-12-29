import { Files } from 'lucide-react'
import { NavLink, Route, Routes } from 'react-router-dom'

import { OrdersPage } from './OrdersPage'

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
        <Route path="/worklist" element={<h1>Today’s worklist</h1>} />
        <Route path="/track" element={<h1>Track an order</h1>} />
        <Route path="*" element={<h1>Page not found</h1>} />
      </Routes>
    </main>
  </>
}
