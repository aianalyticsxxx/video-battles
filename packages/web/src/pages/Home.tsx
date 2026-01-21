import { Link } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { useAuthStore } from '../stores/auth'

export function HomePage() {
  const user = useAuthStore((state) => state.user)

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold text-white mb-6">
            <span className="text-primary-500">Video</span> Battles
          </h1>
          <p className="text-xl text-gray-300 mb-8">
            Compete with streamers in real-time battles. Send gifts, support your
            favorites, and watch the points stack up!
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              to="/battles"
              className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold text-lg"
            >
              Browse Battles
            </Link>
            {!user && (
              <Link
                to="/register"
                className="bg-gray-700 hover:bg-gray-600 text-white px-8 py-3 rounded-lg font-semibold text-lg"
              >
                Create Account
              </Link>
            )}
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 text-left">
            <div className="bg-gray-800 rounded-xl p-6">
              <span className="text-4xl mb-4 block">🎥</span>
              <h3 className="text-xl font-semibold text-white mb-2">
                Live Streaming
              </h3>
              <p className="text-gray-400">
                Watch streamers battle it out in real-time with low-latency video.
              </p>
            </div>

            <div className="bg-gray-800 rounded-xl p-6">
              <span className="text-4xl mb-4 block">🎁</span>
              <h3 className="text-xl font-semibold text-white mb-2">
                Send Gifts
              </h3>
              <p className="text-gray-400">
                Support your favorite streamers by sending gifts that add to their
                score.
              </p>
            </div>

            <div className="bg-gray-800 rounded-xl p-6">
              <span className="text-4xl mb-4 block">🏆</span>
              <h3 className="text-xl font-semibold text-white mb-2">
                Compete & Win
              </h3>
              <p className="text-gray-400">
                5-minute battles decide the winner based on total gift points.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
