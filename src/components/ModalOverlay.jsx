import { useEffect } from 'react';
import { useApp } from '../contexts/hooks';
import { Icon } from './Icons';

export function ModalOverlay() {
  const { modalState, closeModal, toastMsg } = useApp();

  useEffect(() => {
    if (!modalState) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalState, closeModal]);

  return (
    <>
      {modalState && (
        <div
          className="modal-bg"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className={`modal ${modalState.wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
            <button type="button" className="x" aria-label="Close" onClick={closeModal}>
              <Icon name="x" />
            </button>
            {modalState.content}
          </div>
        </div>
      )}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
