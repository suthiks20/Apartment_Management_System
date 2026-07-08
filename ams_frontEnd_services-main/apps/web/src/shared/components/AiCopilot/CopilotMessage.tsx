import React, { useState } from 'react';
import { Message } from './types';

interface Props {
  message: Message;
}

// Minimal markdown renderer — handles bold, italic, tables, bullet lists, headers, code
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  const inlineFormat = (line: string): React.ReactNode => {
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|_(.+?)_|`(.+?)`)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > last) parts.push(line.slice(last, m.index));
      if (m[2]) parts.push(<strong key={m.index}><em>{m[2]}</em></strong>);
      else if (m[3]) parts.push(<strong key={m.index}>{m[3]}</strong>);
      else if (m[4]) parts.push(<em key={m.index}>{m[4]}</em>);
      else if (m[5]) parts.push(<em key={m.index}>{m[5]}</em>);
      else if (m[6]) parts.push(<code key={m.index} style={{ background: 'rgba(0,0,0,0.08)', borderRadius: 3, padding: '1px 4px', fontSize: '0.85em', fontFamily: 'monospace' }}>{m[6]}</code>);
      last = m.index + m[0].length;
    }
    if (last < line.length) parts.push(line.slice(last));
    return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>;
  };

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (line.trim() === '') { i++; continue; }

    // Heading
    const hMatch = line.match(/^(#{1,3})\s+(.+)/);
    if (hMatch) {
      const level = hMatch[1].length;
      const sizes = ['1.05em', '1em', '0.95em'];
      elements.push(
        <div key={i} style={{ fontWeight: 700, fontSize: sizes[level - 1], marginTop: level === 1 ? 6 : 4, marginBottom: 2, color: level === 1 ? 'var(--color-primary, #2563eb)' : 'inherit' }}>
          {inlineFormat(hMatch[2])}
        </div>
      );
      i++; continue;
    }

    // Table: detect by | chars
    if (line.includes('|') && lines[i + 1]?.match(/^[\s|:-]+$/)) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].includes('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      const rows = tableLines
        .filter((l) => !l.match(/^[\s|:-]+$/))
        .map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      if (rows.length > 0) {
        const [header, ...body] = rows;
        elements.push(
          <div key={`table-${i}`} style={{ overflowX: 'auto', margin: '6px 0' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.8em' }}>
              <thead>
                <tr>
                  {header.map((h, ci) => (
                    <th key={ci} style={{ border: '1px solid rgba(0,0,0,0.15)', padding: '4px 8px', background: 'rgba(37,99,235,0.1)', textAlign: 'left', whiteSpace: 'nowrap' }}>
                      {inlineFormat(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, ri) => (
                  <tr key={ri} style={{ background: ri % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.03)' }}>
                    {row.map((cell, ci) => (
                      <td key={ci} style={{ border: '1px solid rgba(0,0,0,0.1)', padding: '3px 8px', whiteSpace: 'nowrap' }}>
                        {inlineFormat(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // Bullet list
    if (line.match(/^[-*•]\s+/)) {
      const items: string[] = [];
      while (i < lines.length && lines[i].match(/^[-*•]\s+/)) {
        items.push(lines[i].replace(/^[-*•]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} style={{ margin: '4px 0', paddingLeft: 18 }}>
          {items.map((item, ii) => (
            <li key={ii} style={{ marginBottom: 2 }}>{inlineFormat(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (line.match(/^\d+\.\s+/)) {
      const items: string[] = [];
      while (i < lines.length && lines[i].match(/^\d+\.\s+/)) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} style={{ margin: '4px 0', paddingLeft: 18 }}>
          {items.map((item, ii) => (
            <li key={ii} style={{ marginBottom: 2 }}>{inlineFormat(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph
    elements.push(<p key={i} style={{ margin: '3px 0', lineHeight: 1.5 }}>{inlineFormat(line)}</p>);
    i++;
  }

  return <>{elements}</>;
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text).catch(() => {});
}

function downloadCSV(content: string) {
  const lines = content.split('\n');
  const tableLines = lines.filter((l) => l.includes('|') && !l.match(/^[\s|:-]+$/));
  if (tableLines.length < 2) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ams-copilot-export.txt'; a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const rows = tableLines.map((l) =>
    l.replace(/^\||\|$/g, '').split('|').map((c) => `"${c.trim().replace(/"/g, '""')}"`)
  );
  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'ams-export.csv'; a.click();
  URL.revokeObjectURL(url);
}

export function CopilotMessage({ message }: Props) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  if (message.isLoading) {
    return (
      <div className="flex gap-2 items-start">
        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs">AI</span>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-none px-3 py-2">
          <div className="flex gap-1 items-center h-4">
            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    );
  }

  const hasTable = message.content.includes('|') && !isUser;

  return (
    <div className={`flex gap-2 items-start ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-white text-xs font-medium">AI</span>
        </div>
      )}
      <div style={{ maxWidth: '90%', minWidth: 0 }}>
        <div
          className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-blue-600 text-white rounded-tr-none'
              : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
          }`}
          style={{ overflowX: isUser ? 'visible' : 'auto' }}
        >
          {isUser ? message.content : renderMarkdown(message.content)}
        </div>
        {!isUser && (
          <div className="flex gap-2 mt-1 pl-1">
            <button
              onClick={() => {
                copyToClipboard(message.content);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-0.5"
              title="Copy"
            >
              {copied ? '✓ Copied' : '⎘ Copy'}
            </button>
            {hasTable && (
              <button
                onClick={() => downloadCSV(message.content)}
                className="text-xs text-blue-500 hover:text-blue-700 flex items-center gap-0.5"
                title="Download as CSV"
              >
                ⬇ Download CSV
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
