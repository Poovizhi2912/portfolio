import { audioStore, setVolume, toggleAudio, toggleMute } from '../audio/audio'
import { MuteIcon, PauseIcon, PlayIcon, VolumeIcon } from './Icons'

/** Minimal music control inside the header: play/pause, mute, volume, and a subtle "playing" indicator. */
export function AudioControl() {
  const a = audioStore.use()
  if (a.available !== 'yes') return null
  const silent = a.muted || a.volume === 0
  return (
    <div className="audio" data-audio-control role="group" aria-label="Ambient music">
      {/* <button
        type="button"
        className="audioBtn audioPlay"
        aria-pressed={a.playing}
        aria-label={a.playing ? 'Pause ambient music' : 'Play ambient music'}
        onClick={toggleAudio}
      >
        {a.playing ? <PauseIcon width={16} height={16} /> : <PlayIcon width={16} height={16} />}
        <span className={`bars${a.playing && !silent ? ' on' : ''}`} aria-hidden><i /><i /><i /></span>
      </button> */}
      <button
        type="button"
        className="audioBtn"
        aria-pressed={a.muted}
        aria-label={a.muted ? 'Unmute music' : 'Mute music'}
        onClick={toggleMute}
      >
        {silent ? <MuteIcon width={16} height={16} /> : <VolumeIcon width={16} height={16} />}
      </button>
      {/* <input
        className="audioVol"
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round((a.muted ? 0 : a.volume) * 100)}
        aria-label="Music volume"
        onChange={(e) => setVolume(Number(e.currentTarget.value) / 100)}
      /> */}
    </div>
  )
}
