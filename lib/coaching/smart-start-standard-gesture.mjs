import {standardVoiceNoticeVisible} from './standard-voice-gesture.mjs';
export function exactSmartStartVoiceGesture({event, document, sessionId, expectedSessionId, disclosure, ready}) {
  if (ready !== true || typeof disclosure !== 'string' || !disclosure.trim() ||
      typeof sessionId !== 'string' || !sessionId || sessionId !== expectedSessionId ||
      event?.isTrusted !== true || event.type !== 'click') return false;
  const button=event.target?.closest?.('button[data-smart-start-standard-voice]');
  if (!button || button.ownerDocument !== document || !button.isConnected || button.disabled ||
      button.dataset.smartStartStandardVoice !== sessionId) return false;
  const describedBy=button.getAttribute('aria-describedby');
  if (!describedBy || /\s/.test(describedBy)) return false;
  const notice=document.getElementById(describedBy);
  const panel=button.closest('[data-smart-start-standard-confirm]');
  return Boolean(panel && notice && panel.contains(notice) &&
      notice.dataset.smartStartStandardNotice === sessionId &&
      notice.textContent === disclosure && standardVoiceNoticeVisible(notice));
}
