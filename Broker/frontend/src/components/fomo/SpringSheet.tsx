import React, { useEffect } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { SPRING_SHEET, triggerHaptic } from '../../lib/physics';

interface SpringSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const SpringSheet: React.FC<SpringSheetProps> = ({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'md:max-w-md',
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      triggerHaptic(8);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Draggable Sheet on Mobile / Spring Modal on Desktop */}
          <motion.div
            initial={{ y: '100%', opacity: 0.6, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: '100%', opacity: 0, scale: 0.96 }}
            transition={SPRING_SHEET}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] bg-[#0B0916] border border-white/[0.08] shadow-[0_-12px_50px_rgba(0,0,0,0.85)] p-5 pb-8 md:p-6`}
          >
            {/* Drag Handle */}
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 cursor-grab active:cursor-grabbing" />
            {title && (
              <h2 className="text-center text-lg font-bold tracking-tight text-white mb-5">
                {title}
              </h2>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
