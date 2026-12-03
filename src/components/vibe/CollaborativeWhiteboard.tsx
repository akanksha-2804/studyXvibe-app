import React, { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  Eraser,
  Highlighter,
  Minus,
  Pen,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type { WhiteboardShape } from '../../types/study';

interface CollaborativeWhiteboardProps {
  shapes: WhiteboardShape[];
  authorUid: string;
  authorName: string;
  onAddShape: (shape: WhiteboardShape) => void;
  onUndo: () => void;
  onClear: () => void;
}

type ToolType = WhiteboardShape['tool'];

const COLORS = ['#0F2442', '#1D63DC', '#0D9488', '#4B5D2A', '#E86A52', '#F59E0B'];

export const CollaborativeWhiteboard: React.FC<CollaborativeWhiteboardProps> = ({
  shapes,
  authorUid,
  authorName,
  onAddShape,
  onUndo,
  onClear,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState('#0F2442');
  const [lineWidth, setLineWidth] = useState(3);
  const [draftShape, setDraftShape] = useState<WhiteboardShape | null>(null);
  const [textPromptPos, setTextPromptPos] = useState<{ x: number; y: number } | null>(null);
  const [textInput, setTextInput] = useState('');
  const isDrawingRef = useRef(false);

  const drawAll = (ctx: CanvasRenderingContext2D, width: number, height: number, list: WhiteboardShape[]) => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Subtle dot grid
    ctx.fillStyle = '#E2E8F0';
    for (let gx = 24; gx < width; gx += 28) {
      for (let gy = 24; gy < height; gy += 28) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    for (const shape of list) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = shape.tool === 'eraser' ? '#FFFFFF' : shape.color;
      ctx.fillStyle = shape.color;
      ctx.lineWidth =
        shape.tool === 'highlighter'
          ? Math.max(12, shape.lineWidth * 3)
          : shape.tool === 'eraser'
          ? 20
          : shape.lineWidth;
      ctx.globalAlpha = shape.tool === 'highlighter' ? 0.3 : 1;

      if (
        (shape.tool === 'pen' || shape.tool === 'highlighter' || shape.tool === 'eraser') &&
        shape.points &&
        shape.points.length > 0
      ) {
        ctx.beginPath();
        ctx.moveTo(shape.points[0].x, shape.points[0].y);
        for (let i = 1; i < shape.points.length; i += 1) {
          ctx.lineTo(shape.points[i].x, shape.points[i].y);
        }
        ctx.stroke();
      } else if (shape.tool === 'rect' && shape.x !== undefined && shape.y !== undefined) {
        ctx.strokeRect(shape.x, shape.y, shape.width ?? 0, shape.height ?? 0);
      } else if (shape.tool === 'circle' && shape.x !== undefined && shape.y !== undefined) {
        const rx = Math.abs((shape.width ?? 0) / 2);
        const ry = Math.abs((shape.height ?? 0) / 2);
        const cx = shape.x + (shape.width ?? 0) / 2;
        const cy = shape.y + (shape.height ?? 0) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (shape.tool === 'line' && shape.x !== undefined && shape.y !== undefined) {
        ctx.beginPath();
        ctx.moveTo(shape.x, shape.y);
        ctx.lineTo(shape.x + (shape.width ?? 0), shape.y + (shape.height ?? 0));
        ctx.stroke();
      } else if (shape.tool === 'text' && shape.text && shape.x !== undefined && shape.y !== undefined) {
        ctx.font = '600 15px "DM Sans", sans-serif';
        ctx.fillText(shape.text, shape.x, shape.y);
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const combined = draftShape ? [...shapes, draftShape] : shapes;
    drawAll(ctx, canvas.width, canvas.height, combined);
  }, [shapes, draftShape]);

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = getPointerCoords(e);
    if (tool === 'text') {
      setTextPromptPos(pos);
      setTextInput('');
      return;
    }
    isDrawingRef.current = true;
    const id = `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      setDraftShape({
        id,
        tool,
        color,
        lineWidth,
        points: [pos],
        authorUid,
        authorName,
      });
    } else {
      setDraftShape({
        id,
        tool,
        color,
        lineWidth,
        x: pos.x,
        y: pos.y,
        width: 0,
        height: 0,
        authorUid,
        authorName,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftShape) return;
    const pos = getPointerCoords(e);
    if (draftShape.points) {
      setDraftShape({
        ...draftShape,
        points: [...draftShape.points, pos],
      });
    } else if (draftShape.x !== undefined && draftShape.y !== undefined) {
      setDraftShape({
        ...draftShape,
        width: pos.x - draftShape.x,
        height: pos.y - draftShape.y,
      });
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !draftShape) return;
    isDrawingRef.current = false;
    onAddShape(draftShape);
    setDraftShape(null);
  };

  const handleCommitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textPromptPos || !textInput.trim()) {
      setTextPromptPos(null);
      return;
    }
    onAddShape({
      id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tool: 'text',
      color,
      lineWidth,
      x: textPromptPos.x,
      y: textPromptPos.y,
      text: textInput.trim().slice(0, 120),
      authorUid,
      authorName,
    });
    setTextPromptPos(null);
    setTextInput('');
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `studyxvibe-whiteboard-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden flex flex-col min-w-0 w-full max-w-full">
      {/* Whiteboard Toolbar */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {(
            [
              { id: 'pen', label: 'Pen', icon: Pen },
              { id: 'highlighter', label: 'Highlight', icon: Highlighter },
              { id: 'rect', label: 'Rectangle', icon: Square },
              { id: 'circle', label: 'Circle', icon: Circle },
              { id: 'line', label: 'Line', icon: Minus },
              { id: 'text', label: 'Text', icon: Type },
              { id: 'eraser', label: 'Eraser', icon: Eraser },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                title={item.label}
                onClick={() => setTool(item.id)}
                className={`p-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  tool === item.id
                    ? 'bg-[#1D63DC] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              className={`w-4 h-4 rounded-full cursor-pointer border-2 ${
                color === c ? 'border-[#0F2442] dark:border-white scale-110' : 'border-white dark:border-slate-700'
              }`}
            />
          ))}
          <select
            aria-label="Stroke width"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="ml-1 px-1.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-[#0F2442] dark:text-white"
          >
            <option value={2}>Thin</option>
            <option value={4}>Medium</option>
            <option value={7}>Bold</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            aria-label="Undo whiteboard stroke"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear whiteboard"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            aria-label="Download whiteboard image"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
        </div>
      </div>

      <div className="relative bg-white w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="collaborative-whiteboard"
          width={960}
          height={460}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full max-w-full h-[280px] sm:h-[420px] touch-none cursor-crosshair block"
        />

        {textPromptPos && (
          <form
            onSubmit={handleCommitText}
            className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 shadow-md flex gap-2"
          >
            <input
              type="text"
              autoFocus
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type label or formula..."
              className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#1D63DC] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Add
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
