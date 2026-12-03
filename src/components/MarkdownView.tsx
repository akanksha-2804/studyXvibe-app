import React from 'react';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

function renderInlineBoldAndCode(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#0F2442] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-sky-300 px-1.5 py-0.5 rounded"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content, className = '' }) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushUnordered = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`ul_${keyPrefix}`}
        className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-300 my-2.5"
      >
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineBoldAndCode(item)}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  const flushOrdered = (keyPrefix: number) => {
    if (orderedItems.length === 0) return;
    blocks.push(
      <ol
        key={`ol_${keyPrefix}`}
        className="list-decimal pl-5 space-y-1.5 text-slate-700 dark:text-slate-300 my-2.5"
      >
        {orderedItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineBoldAndCode(item)}
          </li>
        ))}
      </ol>,
    );
    orderedItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushUnordered(index);
      flushOrdered(index);
      return;
    }

    if (line.startsWith('### ')) {
      flushUnordered(index);
      flushOrdered(index);
      blocks.push(
        <h4
          key={index}
          className="font-display text-base font-semibold text-[#0F2442] dark:text-white mt-4 mb-1.5"
        >
          {renderInlineBoldAndCode(line.slice(4))}
        </h4>,
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushUnordered(index);
      flushOrdered(index);
      blocks.push(
        <h3
          key={index}
          className="font-display text-lg font-bold text-[#0F2442] dark:text-white mt-5 mb-2"
        >
          {renderInlineBoldAndCode(line.slice(3))}
        </h3>,
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushUnordered(index);
      flushOrdered(index);
      blocks.push(
        <h2
          key={index}
          className="font-display text-xl font-bold text-[#0F2442] dark:text-white mt-4 mb-2.5"
        >
          {renderInlineBoldAndCode(line.slice(2))}
        </h2>,
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushOrdered(index);
      listItems.push(line.slice(2));
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      flushUnordered(index);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    if (line === '---' || line === '***') {
      flushUnordered(index);
      flushOrdered(index);
      blocks.push(<hr key={index} className="my-4 border-slate-200 dark:border-slate-700" />);
      return;
    }

    flushUnordered(index);
    flushOrdered(index);
    blocks.push(
      <p key={index} className="text-slate-700 dark:text-slate-300 leading-relaxed my-2">
        {renderInlineBoldAndCode(line)}
      </p>,
    );
  });

  flushUnordered(lines.length + 1);
  flushOrdered(lines.length + 2);

  return <div className={`text-[15px] ${className}`}>{blocks}</div>;
};
