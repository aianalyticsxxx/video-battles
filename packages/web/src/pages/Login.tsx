import { Header } from '../components/layout/Header'
import { LoginForm } from '../components/auth/LoginForm'

export function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4">
        <LoginForm />
      </main>
    </div>
  )
}
