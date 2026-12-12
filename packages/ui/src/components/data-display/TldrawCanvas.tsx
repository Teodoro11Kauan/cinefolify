import { forwardRef, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Text } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import {
  PenTool, Eraser, Select, Hand, Shape, Text as TextIcon,
  ArrowRight, Undo, Redo, ZoomIn, ZoomOut, Download,
  Trash2, Layers, Grid, Minimize2, Maximize2,
  Save, Loader2
} from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';
import { Button } from '../primitives/Button';

interface TldrawCanvasProps {
  value?: string;
  onChange?: (value: string) => void;
  readonly?: boolean;
  className?: string;
  testID?: string;
  height?: number;
  showToolbar?: boolean;
  showMinimap?: boolean;
}

const TOOLS = [
  { id: 'select', icon: Select, label: 'Selecionar (V)', shortcut: 'V' },
  { id: 'hand', icon: Hand, label: 'Mão (H)', shortcut: 'H' },
  { id: 'pen', icon: PenTool, label: 'Caneta (P)', shortcut: 'P' },
  { id: 'eraser', icon: Eraser, label: 'Borracha (E)', shortcut: 'E' },
  { id: 'shape', icon: Shape, label: 'Formas (O)', shortcut: 'O' },
  { id: 'arrow', icon: ArrowRight, label: 'Seta (A)', shortcut: 'A' },
  { id: 'text', icon: TextIcon, label: 'Texto (T)', shortcut: 'T' },
] as const;

type ToolId = typeof TOOLS[number]['id'];

export const TldrawCanvas = forwardRef<HTMLDivElement, TldrawCanvasProps>(
  (
    {
      value,
      onChange,
      readonly = false,
      className,
      testID,
      height = 400,
      showToolbar = true,
      showMinimap = false,
    },
    ref
  ) => {
    const [activeTool, setActiveTool] = useState<ToolId>('select');
    const [zoom, setZoom] = useState(1);
    const [showExport, setShowExport] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const canvasRef = useRef<View>(null);

    const handleToolChange = (tool: ToolId) => {
      if (!readonly) setActiveTool(tool);
    };

    const handleZoomIn = () => setZoom(prev => Math.min(prev * 1.2, 4));
    const handleZoomOut = () => setZoom(prev => Math.max(prev / 1.2, 0.25));
    const handleZoomReset = () => setZoom(1);

    const handleExport = async (format: 'json' | 'png' | 'svg') => {
      setIsLoading(true);
      try {
        // In a real implementation, this would use tldraw's export APIs
        // For now, we'll simulate the export
        if (onChange && format === 'json') {
          onChange(JSON.stringify({
            version: 1,
            shapes: [],
            bindings: [],
            zoom,
            viewport: { x: 0, y: 0 }
          }));
        }
        setShowExport(false);
      } catch (error) {
        console.error('Export failed:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const handleImport = async (json: string) => {
      setIsLoading(true);
      try {
        const data = JSON.parse(json);
        if (onChange) {
          onChange(JSON.stringify(data));
        }
      } catch (error) {
        console.error('Import failed:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const handleClear = () => {
      if (onChange) {
        onChange(JSON.stringify({ version: 1, shapes: [], bindings: [], zoom: 1, viewport: { x: 0, y: 0 } }));
      }
    };

    // WebView would be used here for actual tldraw integration
    // For now, we show a placeholder with drawing capabilities simulation
    const CanvasPlaceholder = () => (
      <View style={styles.canvas} ref={canvasRef} testID={testID}>
        <View style={styles.grid} />
        {value && value !== '{}' && value !== '{"version":1,"shapes":[],"bindings":[],"zoom":1,"viewport":{"x":0,"y":0}}' ? (
          <View style={styles.hasContent}>
            <UIText className="text-body-md text-fg-muted text-center mb-2">Canvas com conteúdo</UIText>
            <UIText className="text-body-xs text-fg-subtle text-center">
              {value.length} chars · Zoom: {Math.round(zoom * 100)}%
            </UIText>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <PenTool className="w-12 h-12 text-fg-subtle opacity-50 mb-3" />
            <UIText className="text-body-md text-fg-muted text-center mb-1">
              {readonly ? 'Visualização do Canvas' : 'Canvas vazio - Comece a desenhar'}
            </UIText>
            <UIText className="text-body-sm text-fg-subtle text-center px-8">
              Use as ferramentas acima para criar diagramas, mapas mentais,
              fluxogramas e anotações visuais.
            </UIText>
          </View>
        )}
        {readonly && (
          <View style={styles.readonlyBadge}>
            <UIText className="text-xs text-fg-muted px-2 py-1 bg-bg/80 rounded">Somente leitura</UIText>
          </View>
        )}
      </View>
    );

    return (
      <View style={cn(styles.container, className)} testID={testID}>
        {showToolbar && (
          <View style={styles.toolbar}>
            <View style={styles.toolbarGroup}>
              {TOOLS.map(tool => (
                <TouchableOpacity
                  key={tool.id}
                  onPress={() => handleToolChange(tool.id)}
                  disabled={readonly}
                  style={cn(
                    styles.toolBtn,
                    activeTool === tool.id && styles.toolBtnActive,
                    readonly && styles.toolBtnDisabled
                  )}
                  activeOpacity={0.7}
                >
                  <tool.icon className={cn('w-4 h-4', activeTool === tool.id ? 'text-accent-text' : 'text-fg-muted')} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.toolbarDivider} />

            <View style={styles.toolbarGroup}>
              <TouchableOpacity onPress={handleZoomOut} disabled={readonly} style={styles.toolBtn} activeOpacity={0.7}>
                <ZoomOut className="w-4 h-4 text-fg-muted" />
              </TouchableOpacity>
              <UIText className={cn('text-body-sm font-mono text-fg', styles.zoomLabel)}>
                {Math.round(zoom * 100)}%
              </UIText>
              <TouchableOpacity onPress={handleZoomIn} disabled={readonly} style={styles.toolBtn} activeOpacity={0.7}>
                <ZoomIn className="w-4 h-4 text-fg-muted" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleZoomReset} disabled={readonly} style={styles.toolBtn} activeOpacity={0.7}>
                <Maximize2 className="w-4 h-4 text-fg-muted" />
              </TouchableOpacity>
            </View>

            <View style={styles.toolbarSpacer} />

            {!readonly && (
              <View style={styles.toolbarGroup}>
                <TouchableOpacity onPress={() => handleExport('json')} style={styles.toolBtn} activeOpacity={0.7}>
                  <Download className="w-4 h-4 text-fg-muted" />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleClear} style={styles.toolBtn} activeOpacity={0.7}>
                  <Trash2 className="w-4 h-4 text-error" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={[styles.canvasWrapper, { height }]}>
          <CanvasPlaceholder />
        </View>

        {!readonly && (
          <View style={styles.shortcutsHint}>
            <UIText className="text-body-xs text-fg-subtle">
              Atalhos: {' '}
              {TOOLS.map(t => `<kbd>${t.shortcut}</kbd>`).join(' ')}
            </UIText>
          </View>
        )}

        <Modal visible={showExport} onClose={() => setShowExport(false)} transparent animationType="fade">
          <TouchableOpacity onPress={() => setShowExport(false)} style={styles.exportOverlay} activeOpacity={0.7} />
          <View style={styles.exportModal}>
            <View style={styles.exportHeader}>
              <UIText className="text-heading-sm font-bold text-fg">Exportar Canvas</UIText>
              <TouchableOpacity onPress={() => setShowExport(false)} style={styles.exportClose} activeOpacity={0.7}>
                <X className="w-5 h-5 text-fg-muted" />
              </TouchableOpacity>
            </View>
            <View style={styles.exportOptions}>
              {[
                { id: 'json', icon: Layers, label: 'JSON', desc: 'Dados completos do canvas' },
                { id: 'png', icon: ImageIcon, label: 'PNG', desc: 'Imagem rasterizada' },
                { id: 'svg', icon: Grid, label: 'SVG', desc: 'Vetor escalável' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => handleExport(opt.id as any)}
                  style={styles.exportOption}
                  activeOpacity={0.7}
                >
                  <opt.icon className="w-6 h-6 text-accent-text" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <UIText className="text-body-md font-medium text-fg">{opt.label}</UIText>
                    <UIText className="text-body-xs text-fg-muted">{opt.desc}</UIText>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Modal>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <Loader2 className="w-8 h-8 text-accent-text animate-spin" />
            <UIText className="text-body-sm text-fg mt-2">Processando...</UIText>
          </View>
        )}
      </View>
    );
  }
);

TldrawCanvas.displayName = 'TldrawCanvas';

import { X, ImageIcon } from 'lucide-react-native';

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F9FBF2',
    borderWidth: 1,
    borderColor: '#E3E6DA',
    borderRadius: 10,
    overflow: 'hidden',
    flex: 1,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: '#EFF1E6',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
    gap: 8,
    flexWrap: 'wrap',
  },
  toolbarGroup: { flexDirection: 'row', gap: 4 },
  toolbarDivider: { width: 1, height: 24, backgroundColor: '#E3E6DA', marginHorizontal: 4 },
  toolbarSpacer: { flex: 1 },
  toolBtn: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E6DA',
  },
  toolBtnActive: {
    backgroundColor: '#FDE3D6',
    borderColor: '#F4743B'
  },
  toolBtnDisabled: { opacity: 0.5 },
  zoomLabel: { minWidth: 50, textAlign: 'center', paddingVertical: 8 },
  canvasWrapper: { flex: 1, position: 'relative' },
  canvas: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  grid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    opacity: 0.5,
  },
  hasContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  readonlyBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
  },
  shortcutsHint: {
    padding: 8,
    backgroundColor: '#EFF1E6',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E3E6DA',
  },
  exportOverlay: { flex: 1, backgroundColor: 'rgba(28, 26, 24, 0.5)' },
  exportModal: {
    position: 'absolute',
    top: '20%',
    left: 16,
    right: 16,
    backgroundColor: '#F9FBF2',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  exportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  exportClose: { padding: 4 },
  exportOptions: { padding: 16, gap: 12 },
  exportOption: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#E3E6DA' },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(250, 248, 245, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
});