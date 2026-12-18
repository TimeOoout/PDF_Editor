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
import { useI18n } from './I18nProvider.jsx';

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
  const { t } = useI18n();
  return (
    <div className="floating-toolbar" role="toolbar" aria-label={t('标注工具')}>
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
              aria-label={`${t(tool.label)} (${tool.shortcut})`}
              aria-pressed={activeTool === tool.id}
              data-tool={tool.id}
              data-tip={`${t(tool.label)}  ${tool.shortcut}`}
            >
              <Icon size={18} strokeWidth={1.9} />
            </button>
          </span>
        );
      })}
    </div>
  );
}
