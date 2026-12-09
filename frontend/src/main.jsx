import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import PageRouter from './PageRouter.jsx';
import { AuthProvider } from "./auth/AuthContext";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <PageRouter />
    </AuthProvider>
  </StrictMode>,
)
