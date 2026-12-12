import { forwardRef, useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Keyboard } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import {
  Bold, Italic, Strikethrough, Code, List, ListOrdered,
  Quote, Link, Image as ImageIcon,
  Heading1, Heading2, Heading3,
  Undo, Redo, Eye, EyeOff, HelpCircle
} from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';
import { Button } from '../primitives/Button';
import { Modal } from '../feedback/Modal';

const TOOLBAR_BUTTONS = [
  { id: 'bold', icon: Bold, format: '**', description: 'Negrito (Ctrl+B)' },
  { id: 'italic', icon: Italic, format: '_', description: 'Itálico (Ctrl+I)' },
  { id: 'strikethrough', icon: Strikethrough, format: '~~', description: 'Riscado' },
  { id: 'code', icon: Code, format: '`', description: 'Código inline' },
  { id: 'h1', icon: Heading1, format: '# ', description: 'Título 1' },
  { id: 'h2', icon: Heading2, format: '## ', description: 'Título 2' },
  { id: 'h3', icon: Heading3, format: '### ', description: 'Título 3' },
  { id: 'quote', icon: Quote, format: '> ', description: 'Citação' },
  { id: 'ul', icon: List, format: '- ', description: 'Lista' },
  { id: 'ol', icon: ListOrdered, format: '1. ', description: 'Lista numerada' },
  { id: 'link', icon: Link, format: '[texto](url)', description: 'Link' },
  { id: 'image', icon: ImageIcon, format: '![alt](url)', description: 'Imagem' },
];

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  showPreview?: boolean;
  defaultPreview?: boolean;
  className?: string;
  testID?: string;
  maxLength?: number;
  minHeight?: number;
}

export const MarkdownEditor = forwardRef<HTMLTextAreaElement, MarkdownEditorProps>(
  (
    {
      value,
      onChange,
      placeholder = 'Escreva em Markdown...',
      label,
      hint,
      error,
      disabled = false,
      required = false,
      showPreview = true,
      defaultPreview = false,
      className,
      testID,
      maxLength,
      minHeight = 200,
    },
    ref
  ) => {
    const [isPreview, setIsPreview] = useState(defaultPreview);
    const [showHelp, setShowHelp] = useState(false);
    const textareaRef = useRef<TextInput>(null);
    const [cursorPosition, setCursorPosition] = useState({ start: 0, end: 0 });

    useEffect(() => {
      if (ref) {
        ref.current = textareaRef.current as any;
      }
    }, [ref]);

    const insertAtCursor = (prefix: string, suffix = '') => {
      if (!textareaRef.current) return;

      const text = value;
      const start = cursorPosition.start;
      const end = cursorPosition.end;
      const selectedText = text.substring(start, end);

      let newText: string;
      let newCursorPos: number;

      if (selectedText) {
        newText = text.substring(0, start) + prefix + selectedText + suffix + text.substring(end);
        newCursorPos = start + prefix.length + selectedText.length + suffix.length;
      } else {
        newText = text.substring(0, start) + prefix + suffix + text.substring(end);
        newCursorPos = start + prefix.length;
      }

      onChange(newText);
      setTimeout(() => {
        setCursorPosition({ start: newCursorPos, end: newCursorPos });
      }, 0);
    };

    const handleSelectionChange = (e: any) => {
      setCursorPosition({ start: e.nativeEvent.selection.start, end: e.nativeEvent.selection.end });
    };

    const handleKeyDown = (e: any) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.nativeEvent.key) {
          case 'b':
            e.preventDefault();
            insertAtCursor('**', '**');
            break;
          case 'i':
            e.preventDefault();
            insertAtCursor('_', '_');
            break;
        }
      }
    };

    const renderMarkdown = (text: string) => {
      // Simple markdown rendering for preview
      return text
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
        .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
        .replace(/\*(.*)\*/gim, '<em>$1</em>')
        .replace(/~~(.*?)~~/gim, '<del>$1</del>')
        .replace(/`(.*?)`/gim, '<code>$1</code>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2">$1</a>')
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/gim, '<img src="$2" alt="$1" />')
        .replace(/\n/gim, '<br>');
    };

    return (
      <View style={styles.container} className={className} testID={testID}>
        {label && (
          <UIText className="text-body-sm font-medium text-fg mb-1" style={styles.label}>
            {label} {required && <Text style={styles.required}>*</Text>}
          </UIText>
        )}

        <View style={styles.editorWrapper}>
          <View style={styles.toolbar}>
            {TOOLBAR_BUTTONS.map(btn => (
              <TouchableOpacity
                key={btn.id}
                onPress={() => insertAtCursor(btn.format, btn.format === '[' ? '](url)' : btn.format === '![' ? '](url)' : '')}
                disabled={disabled}
                style={[styles.toolbarBtn, disabled && styles.toolbarBtnDisabled]}
                activeOpacity={0.7}
              >
                <btn.icon className={cn('w-4 h-4', disabled ? 'text-fg-subtle' : 'text-fg-muted')} />
              </TouchableOpacity>
            ))}
            <View style={styles.toolbarDivider} />
            {showPreview && (
              <TouchableOpacity
                onPress={() => setIsPreview(!isPreview)}
                style={[styles.toolbarBtn, isPreview && styles.toolbarBtnActive]}
                activeOpacity={0.7}
              >
                <Eye className={cn('w-4 h-4', isPreview ? 'text-accent-text' : 'text-fg-muted')} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setShowHelp(!showHelp)}
              style={styles.toolbarBtn}
              activeOpacity={0.7}
            >
              <HelpCircle className="w-4 h-4 text-fg-muted" />
            </TouchableOpacity>
          </View>

          <View style={[styles.contentArea, { minHeight }]}>
            {isPreview ? (
              <ScrollView style={styles.previewArea} contentContainerStyle={styles.previewContent}>
                <Text style={styles.previewText}>{value || placeholder}</Text>
              </ScrollView>
            ) : (
              <TextInput
                ref={textareaRef}
                value={value}
                onChangeText={onChange}
                onSelectionChange={handleSelectionChange}
                onKeyPress={handleKeyDown}
                placeholder={placeholder}
                placeholderTextColor="#8A90A0"
                multiline
                numberOfLines={15}
                style={cn(styles.textarea, error && styles.textareaError, disabled && styles.textareaDisabled)}
                editable={!disabled}
                maxLength={maxLength}
                dataDetectorTypes={[]}
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect={false}
                textAlignVertical="top"
              />
            )}
          </View>

          {(maxLength || showPreview) && (
            <View style={styles.footer}>
              {maxLength && (
                <UIText className={cn('text-body-xs', value.length > maxLength * 0.9 ? 'text-warning' : 'text-fg-muted')}>
                  {value.length}/{maxLength}
                </UIText>
              )}
            </View>
          )}

          {hint && !error && (
            <UIText className="text-body-xs text-fg-muted mt-1" style={styles.hint}>{hint}</UIText>
          )}
          {error && <UIText className="text-body-xs text-error mt-1" style={styles.errorText}>{error}</UIText>}
        </View>

        {showHelp && (
          <Modal visible={showHelp} onClose={() => setShowHelp(false)} transparent animationType="fade">
            <TouchableOpacity onPress={() => setShowHelp(false)} style={styles.helpOverlay} activeOpacity={0.7} />
            <View style={styles.helpModal}>
              <View style={styles.helpHeader}>
                <UIText className="text-heading-sm font-bold text-fg">Ajuda do Markdown</UIText>
                <TouchableOpacity onPress={() => setShowHelp(false)} style={styles.helpClose} activeOpacity={0.7}>
                  <X className="w-5 h-5 text-fg-muted" />
                </TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={styles.helpContent}>
                {[
                  { syntax: '**negrito**', result: 'negrito' },
                  { syntax: '_itálico_', result: 'itálico' },
                  { syntax: '~~riscado~~', result: 'riscado' },
                  { syntax: '`código`', result: 'código' },
                  { syntax: '# Título 1', result: 'Título 1' },
                  { syntax: '## Título 2', result: 'Título 2' },
                  { syntax: '### Título 3', result: 'Título 3' },
                  { syntax: '> citação', result: 'citação' },
                  { syntax: '- item', result: '• item' },
                  { syntax: '1. item', result: '1. item' },
                  { syntax: '[link](url)', result: 'link' },
                  { syntax: '![img](url)', result: 'imagem' },
                ].map((item, i) => (
                  <View key={i} style={styles.helpRow}>
                    <UIText className="text-body-sm font-mono text-fg-muted" style={styles.helpSyntax}>{item.syntax}</UIText>
                    <UIText className="text-body-sm text-fg" style={styles.helpResult}>{item.result}</UIText>
                  </View>
                ))}
              </ScrollView>
            </View>
          </Modal>
        )}
      </View>
    );
  }
);

MarkdownEditor.displayName = 'MarkdownEditor';

import { X } from 'lucide-react-native';

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { flexDirection: 'row', alignItems: 'center' },
  required: { color: '#F4743B' },
  editorWrapper: {
    backgroundColor: '#F9FBF2',
    borderWidth: 1,
    borderColor: '#E3E6DA',
    borderRadius: 10,
    overflow: 'hidden',
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    gap: 4,
    backgroundColor: '#EFF1E6',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  toolbarBtn: {
    padding: 8,
    borderRadius: 6,
  },
  toolbarBtnActive: {
    backgroundColor: '#FDE3D6',
  },
  toolbarBtnDisabled: {
    opacity: 0.5,
  },
  toolbarDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E3E6DA',
    marginHorizontal: 4,
  },
  contentArea: { },
  textarea: {
    padding: 12,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'JetBrainsMono-Regular',
    color: '#373F51',
    flex: 1,
  },
  textareaError: { borderColor: '#F4743B' },
  textareaDisabled: { backgroundColor: '#EFF1E6' },
  previewArea: { flex: 1 },
  previewContent: { padding: 16 },
  previewText: { fontSize: 15, lineHeight: 24, color: '#373F51' },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', padding: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E3E6DA' },
  hint: { marginLeft: 4 },
  errorText: { marginLeft: 4 },
  helpOverlay: { flex: 1, backgroundColor: 'rgba(28, 26, 24, 0.5)' },
  helpModal: {
    position: 'absolute',
    top: '10%',
    left: 16,
    right: 16,
    bottom: '10%',
    backgroundColor: '#F9FBF2',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  helpHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  helpClose: { padding: 4 },
  helpContent: { padding: 16, gap: 12 },
  helpRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  helpSyntax: { flex: 1 },
  helpResult: { flex: 1, textAlign: 'right', color: '#373F51' },
});