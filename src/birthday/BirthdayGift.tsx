import { Modal } from '@mantine/core';
import { useState } from 'react';
import { GiftIcon } from '../layout/icons';
import './birthday.css';

const base = import.meta.env.BASE_URL;

// The wishes live here, so the text is easy to change.
const TITLE = 'Happy Birthday dear Teacher!';
const WISHES = [
  'We wish you to feel yourself better and hope that this app help you with that. Wish you happiness, joy, delight, gladness, cheerfulness and contentment.',
  'Besides other things, we wish you success with MAP. What you’re planning to do is a great goal that will help many people and perhaps not just people. We’re sure you’ll succeed, and we’re keeping our fingers crossed that everything works out.',
  'You’re the best English teacher and we want you to keep being that incredible.',
];
const SIGNATURE = 'Sasha and Tolia';

// React does not write the muted attribute, and Safari refuses to autoplay without it.
function startMuted(video: HTMLVideoElement | null) {
  if (!video) return;
  video.muted = true;
  video.setAttribute('muted', '');
  video.play().catch(() => {});
}

/** The rainbow gift in the header. Opens the birthday greeting. */
export function BirthdayGift() {
  const [open, setOpen] = useState(false);
  const [videoOk, setVideoOk] = useState(true);

  return (
    <>
      <button
        type="button"
        className="app-icon-btn gift-btn"
        aria-label="A gift for you"
        title="A gift for you"
        onClick={() => setOpen(true)}
      >
        <GiftIcon />
      </button>
      <Modal
        opened={open}
        onClose={() => setOpen(false)}
        size={520}
        centered
        padding={0}
        withCloseButton
        classNames={{ content: 'bday-modal', header: 'bday-header', body: 'bday-body', close: 'bday-close' }}
        overlayProps={{ backgroundOpacity: 0.55, blur: 4 }}
        aria-label={TITLE}
      >
        <div className="bday-stage">
          {videoOk && (
            <video
              className="bday-video"
              src={`${base}birthday/video.mp4`}
              ref={startMuted}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setVideoOk(false)}
            />
          )}
          <div className="bday-shade" />
          <div className="bday-content">
            <h2 className="bday-title">{TITLE}</h2>
            {WISHES.map((wish) => (
              <p key={wish}>{wish}</p>
            ))}
            <p className="bday-sign">{SIGNATURE} 💖</p>
          </div>
        </div>
      </Modal>
    </>
  );
}
