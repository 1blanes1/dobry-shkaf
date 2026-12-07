import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.tsx'
import { QueryProvider } from './app/providers/QueryProvider.tsx'
import { AuthProvider } from './entities/session/AuthProvider.tsx'
import { RoleProvider } from './entities/session/RoleProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <AuthProvider>
        <RoleProvider>
          <App />
        </RoleProvider>
      </AuthProvider>
    </QueryProvider>
  </StrictMode>,
)
