import { Files } from 'lucide-react'
import { NavLink } from 'react-router-dom'

export function Navbar() {
  return <header className="site-header">
      <NavLink to="/" className="brand"><Files size={20} aria-hidden="true" /> PaperTrail</NavLink>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>Orders</NavLink>
        <NavLink to="/worklist">Worklist</NavLink>
        <NavLink to="/track">Track an order</NavLink>
      </nav>
    </header>
}
