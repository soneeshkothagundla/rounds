import { Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import Workbench from './pages/Workbench.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/app" element={<Workbench />} />
    </Routes>
  )
}
