import React from 'react';
import { Modal } from './Modal';
import { cls } from './styles';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  onConfirm,
  onClose,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <button type="button" className={cls.btnSecondary} onClick={onClose}>
          Cancel
        </button>
        {tone === 'danger' ? (
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-md bg-fail px-3.5 text-[13px] font-medium text-white transition hover:opacity-90"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        ) : (
          <button type="button" className={cls.btnPrimary} onClick={onConfirm}>
            {confirmLabel}
          </button>
        )}
      </>
    }
  >
    <div className="text-[13px] leading-6 text-ink-2">{description}</div>
  </Modal>
);
