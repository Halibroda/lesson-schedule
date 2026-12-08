import { Modal } from '@mantine/core';
import { useState } from 'react';
import { GiftIcon } from '../layout/icons';
import './birthday.css';

const base = import.meta.env.BASE_URL;

// The wishes live here, so the text is easy to change.
const TITLE = 'З Днем народження!';
const WISHES = [
  'Бажаємо Вам щастя, здоров’я та багато радісних моментів.',
  'Нехай кожен урок приносить задоволення, а учні — лише гордість і добрі новини.',
  'Нехай мрії збуваються, натхнення не закінчується, а поруч завжди будуть найближчі люди.',
  'Дякуємо, що Ви вчите нас не лише англійської, а й упевненості.',
];
const SIGNATURE = 'Ваші учні';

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
