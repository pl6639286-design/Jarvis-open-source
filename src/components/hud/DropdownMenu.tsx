import { AnimatePresence, motion } from 'framer-motion';
import {
  BrainCircuit,
  Cpu,
  Download,
  History,
  KeyRound,
  Mic,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type { ModalKind } from '../../types';

interface DropdownMenuProps {
  open: boolean;
  onNewChat: () => void;
  onOpenModal: (kind: ModalKind) => void;
}

const MENU_ITEMS: Array<{
  id: 'new' | Exclude<ModalKind, null>;
  label: string;
  Icon: typeof Plus;
}> = [
  { id: 'new', label: '+ New Chat', Icon: Plus },
  { id: 'history', label: 'Chat History', Icon: History },
  { id: 'endpoints', label: 'API Keys & Endpoints', Icon: KeyRound },
  { id: 'models', label: 'Model Selector', Icon: Cpu },
  { id: 'voice', label: 'Voice & Mic Settings', Icon: Mic },
  { id: 'memory', label: 'Memory & System Prompt', Icon: BrainCircuit },
  { id: 'export', label: 'Export / Clear Chat', Icon: Download },
  { id: 'preferences', label: 'Preferences & Theme', Icon: SlidersHorizontal },
];

export function DropdownMenu({ open, onNewChat, onOpenModal }: DropdownMenuProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="menu"
          aria-label="J.A.R.V.I.S. menu"
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="hud-menu-glass absolute top-14 right-3 z-40 w-64 rounded-xl p-1.5"
        >
          {MENU_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={() => (id === 'new' ? onNewChat() : onOpenModal(id))}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#E8F7FF]/90 transition-colors hover:bg-[#4BD6FF]/14 hover:text-[#E8F7FF] cursor-pointer whitespace-nowrap"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#4BD6FF]" />
              <span>{label}</span>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
