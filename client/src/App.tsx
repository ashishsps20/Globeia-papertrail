import { Route, Routes } from 'react-router-dom'

import { Navbar } from './components/Navbar'
import { OrdersPage } from './pages/OrdersPage'
import { WorklistPage } from './pages/WorklistPage'
import { TrackPage } from './pages/TrackPage'

export function App() {
  return <>
    <Navbar />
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
