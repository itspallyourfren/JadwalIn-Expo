// src/components/ModalBackdrop.tsx - Reusable High-Performance Solid Dimming & Radial Vignette Backdrop
import React from 'react';
import { motion } from 'framer-motion';

export interface ModalBackdropProps {
  children: React.ReactNode;
  onClose?: () => void;
  zIndex?: string; // default 'z-[100]'
  className?: string;
}

export const ModalBackdrop: React.FC<ModalBackdropProps> = ({
  children,
  onClose,
  zIndex = 'z-[100]',
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={`fixed inset-0 ${zIndex} flex items-center justify-center p-6 select-none pointer-events-auto ${className}`}
      style={{
        background: 'rgba(36, 23, 17, 0.78)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      {children}
    </motion.div>
  );
};
