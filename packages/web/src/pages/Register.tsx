import { Header } from '../components/layout/Header'
import { RegisterForm } from '../components/auth/RegisterForm'

export function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4">
        <RegisterForm />
      </main>
    </div>
  )
}
