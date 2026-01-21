import { Link } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth'

export function Header() {
  const { user, logout } = useAuthStore()

  return (
    <header className="bg-gray-900 border-b border-gray-800">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold text-primary-500">
          Video Battles
        </Link>

        <nav className="flex items-center gap-6">
          <Link to="/battles" className="text-gray-300 hover:text-white">
            Battles
          </Link>

          {user ? (
            <>
              <Link to="/coins" className="flex items-center gap-2 text-yellow-400">
                <span className="text-lg">🪙</span>
                <span>{user.coinBalance}</span>
              </Link>
              <div className="flex items-center gap-4">
                <span className="text-gray-300">{user.username}</span>
                <button
                  onClick={logout}
                  className="text-gray-400 hover:text-white"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-gray-300 hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
