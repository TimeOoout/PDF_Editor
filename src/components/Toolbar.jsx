import {
  Hand,
  Highlighter,
  ImageMinus,
  ImagePlus,
  MousePointer2,
  PenLine,
  Square,
  StickyNote,
  TextCursorInput,
  Type,
} from 'lucide-react';
import { TOOL_DEFS } from '../lib/annotations.js';

const ICONS = {
  select: MousePointer2,
  hand: Hand,
  text: Type,
  image: ImagePlus,
  highlight: Highlighter,
  rewrite: TextCursorInput,
  removeImage: ImageMinus,
  pen: PenLine,
  shape: Square,
  note: StickyNote,
};

export default function Toolbar({ activeTool, onToolChange }) {
  return (
    <div className="floating-toolbar" role="toolbar" aria-label="标注工具">
      {TOOL_DEFS.map((tool, index) => {
        const Icon = ICONS[tool.id];
        const separated = index === 2;
        return (
          <span className="tool-slot" key={tool.id}>
            {separated && <span className="tool-separator" aria-hidden="true" />}
            <button
              type="button"
              className={`tool-btn ${activeTool === tool.id ? 'is-active' : ''}`}
              onClick={() => onToolChange(tool.id)}
              aria-label={`${tool.label}（${tool.shortcut}）`}
              aria-pressed={activeTool === tool.id}
              data-tool={tool.id}
              data-tip={`${tool.label}  ${tool.shortcut}`}
            >
              <Icon size={18} strokeWidth={1.9} />
            </button>
          </span>
        );
      })}
    </div>
  );
}
