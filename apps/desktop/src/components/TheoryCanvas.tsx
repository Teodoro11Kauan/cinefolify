import { useEffect, useMemo, useRef } from 'react';
import {
  Tldraw,
  getSnapshot,
  renderPlaintextFromRichText,
  type Editor,
  type TLEditorSnapshot,
  type TLRichText,
  type TLShape,
  type TLStoreSnapshot,
} from 'tldraw';
import 'tldraw/tldraw.css';
import type { CanvasApi, CanvasOutline } from '@/lib/canvas-api';

/**
 * Quadro da teoria (tldraw 3). Carregado com React.lazy: o tldraw pesa e só
 * entra quando alguém abre uma teoria em quadro.
 */
export default function TheoryCanvas({
  initial,
  readOnly,
  dark,
  onReady,
  onDocumentChange,
}: {
  initial: unknown;
  readOnly: boolean;
  dark: boolean;
  onReady?: (api: CanvasApi) => void;
  /** Chamado a cada mudança feita pela pessoa no documento (não na câmera/seleção) */
  onDocumentChange?: () => void;
}) {
  const editorRef = useRef<Editor | null>(null);
  const changeRef = useRef(onDocumentChange);
  changeRef.current = onDocumentChange;

  // O snapshot inicial só vale na montagem (o tldraw passa a ser a fonte da verdade)
  const snapshot = useMemo(() => toSnapshot(initial), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    editorRef.current?.updateInstanceState({ isReadonly: readOnly });
  }, [readOnly]);

  useEffect(() => {
    editorRef.current?.user.updateUserPreferences({ colorScheme: dark ? 'dark' : 'light' });
  }, [dark]);

  return (
    <div className="absolute inset-0">
      <Tldraw
        snapshot={snapshot}
        maxAssetSize={1024 * 1024}
        maxImageDimension={1600}
        acceptedVideoMimeTypes={[]}
        onMount={(editor) => {
          editorRef.current = editor;
          editor.updateInstanceState({ isReadonly: readOnly });
          editor.user.updateUserPreferences({ colorScheme: dark ? 'dark' : 'light' });
          if (readOnly) editor.zoomToFit({ animation: { duration: 0 } });

          const unlisten = editor.store.listen(() => changeRef.current?.(), { source: 'user', scope: 'document' });

          onReady?.({
            snapshot: () => getSnapshot(editor.store),
            shapeCount: () => editor.getCurrentPageShapeIds().size,
            exportPng: async () => {
              const ids = [...editor.getCurrentPageShapeIds()];
              if (!ids.length) return null;
              const { blob } = await editor.toImage(ids, { format: 'png', background: true, padding: 32, pixelRatio: 2 });
              return blob;
            },
            exportSvg: async () => {
              const ids = [...editor.getCurrentPageShapeIds()];
              if (!ids.length) return null;
              const res = await editor.getSvgString(ids, { background: true, padding: 32 });
              return res?.svg ?? null;
            },
            outline: () => buildOutline(editor),
          });

          return () => {
            unlisten();
            editorRef.current = null;
          };
        }}
      />
    </div>
  );
}

/** Aceita o formato completo (document + session) ou só o store. Qualquer outra coisa vira quadro vazio. */
function toSnapshot(raw: unknown): TLEditorSnapshot | TLStoreSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const isStore = (v: unknown) => !!v && typeof v === 'object' && 'store' in (v as object) && 'schema' in (v as object);
  if (isStore(r.document)) return r as unknown as TLEditorSnapshot;
  if (isStore(r)) return r as unknown as TLStoreSnapshot;
  return undefined;
}

function shapeText(editor: Editor, shape: TLShape): string {
  const props = shape.props as { richText?: TLRichText; text?: string; name?: string };
  try {
    if (props.richText) return renderPlaintextFromRichText(editor, props.richText).trim();
  } catch {
    // formato inesperado: ignora a forma
  }
  if (typeof props.text === 'string') return props.text.trim();
  return '';
}

function buildOutline(editor: Editor): CanvasOutline {
  const shapes = editor.getCurrentPageShapesSorted();
  const pos = (s: TLShape) => {
    const b = editor.getShapePageBounds(s);
    return { x: b?.x ?? 0, y: b?.y ?? 0 };
  };
  const readingOrder = (a: TLShape, b: TLShape) => {
    const pa = pos(a);
    const pb = pos(b);
    // Mesma "linha" se a diferença vertical for pequena
    return Math.abs(pa.y - pb.y) > 40 ? pa.y - pb.y : pa.x - pb.x;
  };

  const frames = shapes.filter((s) => s.type === 'frame').sort(readingOrder);
  const frameIds = new Set(frames.map((f) => f.id as string));
  const texts = shapes.filter((s) => s.type !== 'frame' && s.type !== 'arrow').sort(readingOrder);

  const outline: CanvasOutline = { frames: [], loose: [], links: [] };
  for (const f of frames) {
    const items = texts
      .filter((s) => s.parentId === f.id)
      .map((s) => shapeText(editor, s))
      .filter(Boolean);
    outline.frames.push({ name: ((f.props as { name?: string }).name ?? '').trim(), items });
  }
  outline.loose = texts
    .filter((s) => !frameIds.has(s.parentId as string))
    .map((s) => shapeText(editor, s))
    .filter(Boolean);

  for (const arrow of shapes.filter((s) => s.type === 'arrow')) {
    try {
      const bindings = editor.getBindingsFromShape(arrow, 'arrow') as { toId: TLShape['id']; props: { terminal: 'start' | 'end' } }[];
      const start = bindings.find((b) => b.props.terminal === 'start');
      const end = bindings.find((b) => b.props.terminal === 'end');
      if (!start || !end) continue;
      const a = editor.getShape(start.toId);
      const b = editor.getShape(end.toId);
      const from = a ? shapeText(editor, a) || (a.type === 'frame' ? (a.props as { name?: string }).name ?? '' : '') : '';
      const to = b ? shapeText(editor, b) || (b.type === 'frame' ? (b.props as { name?: string }).name ?? '' : '') : '';
      if (from && to) outline.links.push({ from, to, label: shapeText(editor, arrow) });
    } catch {
      // seta sem ligação válida
    }
  }
  return outline;
}
