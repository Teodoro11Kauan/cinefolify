import { forwardRef, useEffect, useState } from 'react';
import { View, StyleSheet, Modal as RNModal, TouchableOpacity, Text, Keyboard, Pressable } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { X } from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';
import { Button } from '../primitives/Button';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'full';
  closeOnOverlayClick?: boolean;
  presentationStyle?: 'pageSheet' | 'formSheet' | 'overFullScreen';
  animationType?: 'none' | 'slide' | 'fade';
}

export const Modal = forwardRef<HTMLDivElement, ModalProps>(
  (
    {
      visible,
      onClose,
      title,
      description,
      children,
      size = 'md',
      closeOnOverlayClick = true,
      presentationStyle = 'pageSheet',
      animationType = 'slide',
    },
    ref
  ) => {
    const [isVisible, setIsVisible] = useState(visible);

    useEffect(() => {
      setIsVisible(visible);
    }, [visible]);

    const handleClose = () => {
      setIsVisible(false);
      onClose();
    };

    const handleOverlayPress = () => {
      if (closeOnOverlayClick) handleClose();
    };

    if (!isVisible) return null;

    return (
      <RNModal
        visible={isVisible}
        onRequestClose={handleClose}
        presentationStyle={presentationStyle}
        animationType={animationType}
        transparent
        supportedOrientations={['portrait', 'landscape-left', 'landscape-right', 'portrait-upside-down']}
      >
        <Pressable onPress={handleOverlayPress} style={styles.overlay} />
        <View style={[styles.container, styles[size]]} pointerEvents="box-none">
          <View style={styles.content}>
            <View style={styles.handle} />
            {(title || description) && (
              <View style={styles.header}>
                <View style={styles.headerContent}>
                  {title && <UIText className="text-heading-sm font-bold text-fg">{title}</UIText>}
                  {description && <UIText className="text-body-sm text-fg-muted mt-1">{description}</UIText>}
                </View>
                <TouchableOpacity onPress={handleClose} style={styles.closeBtn} activeOpacity={0.7}>
                  <X className="w-5 h-5 text-fg-muted" />
                </TouchableOpacity>
              </View>
            )}
            <View style={styles.body}>{children}</View>
          </View>
        </View>
      </RNModal>
    );
  }
);

Modal.displayName = 'Modal';

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(28, 26, 24, 0.5)' },
  container: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16 },
  sm: { maxHeight: '60%' },
  md: { maxHeight: '75%' },
  lg: { maxHeight: '85%' },
  full: { maxHeight: '95%' },
  content: {
    backgroundColor: '#F9FBF2',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    maxHeight: '100%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E3E6DA',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  headerContent: { flex: 1, marginRight: 16 },
  closeBtn: { padding: 8 },
  body: { paddingHorizontal: 20, paddingBottom: 20, maxHeight: '100%' },
});

interface ActionSheetOption {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  options: ActionSheetOption[];
  cancelLabel?: string;
}

export const ActionSheet = forwardRef<HTMLDivElement, ActionSheetProps>(
  (
    { visible, onClose, title, message, options, cancelLabel = 'Cancelar' },
    ref
  ) => {
    if (!visible) return null;

    return (
      <RNModal
        visible={visible}
        onRequestClose={onClose}
        presentationStyle="pageSheet"
        animationType="slide"
        transparent
      >
        <Pressable onPress={onClose} style={styles.overlay} />
        <View style={styles.actionSheetContainer} pointerEvents="box-none">
          <View style={styles.actionSheetContent}>
            <View style={styles.handle} />
            {title && <UIText className="text-heading-sm font-bold text-fg text-center mb-2">{title}</UIText>}
            {message && <UIText className="text-body-md text-fg-muted text-center mb-4">{message}</UIText>}
            <View style={styles.optionsList}>
              {options.map((option, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    option.onPress();
                    onClose();
                  }}
                  disabled={option.disabled}
                  style={[
                    styles.optionBtn,
                    option.destructive && styles.optionBtnDestructive,
                    option.disabled && styles.optionBtnDisabled,
                  ]}
                  activeOpacity={0.7}
                >
                  <UIText
                    className={cn(
                      'text-body-md font-medium',
                      option.destructive ? 'text-error' : 'text-fg',
                      option.disabled && 'text-fg-subtle'
                    )}
                    style={styles.optionText}
                  >
                    {option.label}
                  </UIText>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={onClose}
                style={styles.cancelBtn}
                activeOpacity={0.7}
              >
                <UIText className="text-body-md font-semibold text-fg">{cancelLabel}</UIText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>
    );
  }
);

ActionSheet.displayName = 'ActionSheet';

const actionSheetStyles = StyleSheet.create({
  ...styles,
  actionSheetContainer: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16 },
  actionSheetContent: {
    backgroundColor: '#F9FBF2',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    paddingBottom: 32,
  },
  optionsList: { gap: 8, marginTop: 8 },
  optionBtn: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center' },
  optionBtnDestructive: { backgroundColor: '#FEF2F2' },
  optionBtnDisabled: { opacity: 0.5 },
  optionText: { },
  cancelBtn: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#EFF1E6', alignItems: 'center', marginTop: 8, borderWidth: 1, borderColor: '#E3E6DA' },
});