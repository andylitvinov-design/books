'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Play, X } from 'lucide-react'
import styles from './my-coach-carmen-reel.module.css'

const copy = {
  ru: {
    play: 'Смотреть ролик',
    close: 'Закрыть',
    retry: 'Повторить',
    error: 'Не удалось загрузить видео.',
  },
  en: {
    play: 'Watch video',
    close: 'Close',
    retry: 'Retry',
    error: 'Could not load the video.',
  },
}

export default function MyCoachCarmenReel({ reel, onOpen }) {
  const trigger = useRef(null)
  const dialog = useRef(null)
  const titleId = useId()
  const video = useRef(null)
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const text = copy[reel.locale]

  useEffect(() => {
    if (!open) return
    const player = video.current
    return () => player?.pause()
  }, [open])

  function play(reload = false) {
    const player = video.current
    if (!player) return
    if (reload) player.load()
    const markFailed = error => {
      if (error?.name === 'AbortError' || error?.name === 'NotAllowedError') return
      if (dialog.current?.open && player === video.current) setFailed(true)
    }
    try {
      player.play()?.catch(markFailed)
    } catch (error) {
      markFailed(error)
    }
  }

  function show() {
    const panel = dialog.current
    if (!panel || panel.open) return
    onOpen?.()
    setFailed(false)
    panel.showModal()
    // Mount the media and play it within the original tap for mobile browsers.
    flushSync(() => setOpen(true))
    play()
  }

  function onClose() {
    video.current?.pause()
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  function retry() {
    setFailed(false)
    play(true)
  }

  function stopFeedGesture(event) {
    event.stopPropagation()
  }

  return <>
    <button
      ref={trigger}
      type="button"
      className={styles.trigger}
      data-coach-carmen-reel
      aria-haspopup="dialog"
      aria-label={text.play + ' · ' + reel.title}
      onClick={show}
    >
      <Play size={17} fill="currentColor" aria-hidden="true" />
      <span>{reel.title}</span>
    </button>
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-coach-carmen-reel-dialog
      aria-labelledby={titleId}
      onClose={onClose}
      onWheel={stopFeedGesture}
      onTouchStart={stopFeedGesture}
      onTouchEnd={stopFeedGesture}
    >
      <header className={styles.header}>
        <h2 id={titleId}>{reel.title}</h2>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
          <X size={18} aria-hidden="true" />
          <span>{text.close}</span>
        </button>
      </header>
      {open && <video
        ref={video}
        className={styles.video}
        src={reel.src}
        width="720"
        height="1280"
        controls
        playsInline
        preload="none"
        aria-label={reel.title}
        onPlaying={() => setFailed(false)}
        onError={() => setFailed(true)}
      />}
      {open && failed && <div className={styles.error}>
        <p role="status">{text.error}</p>
        <button type="button" className={styles.close} onClick={retry}>{text.retry}</button>
      </div>}
    </dialog>
  </>
}
