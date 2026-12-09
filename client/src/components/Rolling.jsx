import { AnimatePresence, motion } from 'motion/react';
import { ease } from '../lib/motion.js';

// Nombre qui "roule" verticalement quand il change (quantités, compteurs).
export default function Rolling({ value, className = '' }) {
  return (
    <span className={`rolling ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.45, ease: ease.out }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
