import { useBattleStore } from '../../stores/battle'

export function ScoreBoard() {
  const { scores, timeRemaining, battle } = useBattleStore()

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const totalPoints = scores.A + scores.B
  const teamAPercent = totalPoints > 0 ? (scores.A / totalPoints) * 100 : 50
  const teamBPercent = totalPoints > 0 ? (scores.B / totalPoints) * 100 : 50

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      {/* Timer */}
      <div className="text-center mb-4">
        <span
          className={`text-4xl font-mono font-bold ${
            timeRemaining <= 30 ? 'text-red-500 animate-pulse' : 'text-white'
          }`}
        >
          {formatTime(timeRemaining)}
        </span>
        {battle?.status === 'lobby' && (
          <p className="text-gray-400 text-sm mt-1">Waiting to start...</p>
        )}
        {battle?.status === 'ended' && (
          <p className="text-yellow-400 text-sm mt-1">Battle ended!</p>
        )}
      </div>

      {/* Score bars */}
      <div className="flex items-center gap-4">
        {/* Team A */}
        <div className="flex-1 text-right">
          <span className="text-battle-teamA font-bold text-2xl">{scores.A}</span>
          <p className="text-gray-400 text-sm">Team A</p>
        </div>

        {/* Progress bar */}
        <div className="flex-[2] h-4 bg-gray-700 rounded-full overflow-hidden flex">
          <div
            className="bg-battle-teamA transition-all duration-300"
            style={{ width: `${teamAPercent}%` }}
          />
          <div
            className="bg-battle-teamB transition-all duration-300"
            style={{ width: `${teamBPercent}%` }}
          />
        </div>

        {/* Team B */}
        <div className="flex-1 text-left">
          <span className="text-battle-teamB font-bold text-2xl">{scores.B}</span>
          <p className="text-gray-400 text-sm">Team B</p>
        </div>
      </div>

      {/* Winner announcement */}
      {battle?.status === 'ended' && battle.winnerTeam && (
        <div
          className={`mt-4 text-center p-4 rounded-lg ${
            battle.winnerTeam === 'A'
              ? 'bg-battle-teamA/20 text-battle-teamA'
              : 'bg-battle-teamB/20 text-battle-teamB'
          }`}
        >
          <span className="text-2xl font-bold">
            🏆 Team {battle.winnerTeam} Wins!
          </span>
        </div>
      )}

      {battle?.status === 'ended' && !battle.winnerTeam && (
        <div className="mt-4 text-center p-4 rounded-lg bg-gray-700 text-gray-300">
          <span className="text-2xl font-bold">It's a tie!</span>
        </div>
      )}
    </div>
  )
}
