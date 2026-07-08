import React from 'react';

interface Props {
  onClick: () => void;
  isOpen: boolean;
}

export function CopilotButton({ onClick, isOpen }: Props) {
  return (
    <button
      onClick={onClick}
      title="AMS Copilot"
      className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white text-xl transition-all duration-200 hover:scale-110 active:scale-95 ${
        isOpen ? 'bg-gray-700 rotate-90' : 'bg-blue-600 hover:bg-blue-700'
      }`}
    >
      {isOpen ? '✕' : '🤖'}
    </button>
  );
}
