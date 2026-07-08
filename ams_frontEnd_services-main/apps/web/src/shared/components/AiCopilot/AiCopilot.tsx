import React, { useState } from 'react';
import { CopilotButton } from './CopilotButton';
import { CopilotChat } from './CopilotChat';

export function AiCopilot() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
      }}
    >
      {isOpen && (
        <div style={{ marginBottom: '12px' }}>
          <CopilotChat onClose={() => setIsOpen(false)} />
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <CopilotButton
          onClick={() => setIsOpen((prev) => !prev)}
          isOpen={isOpen}
        />
      </div>
    </div>
  );
}
