import { forwardRef, useId } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList, TextInput } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { ChevronDown, ChevronUp, X, Search } from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  value?: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  className?: string;
  testID?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      value,
      onChange,
      options,
      placeholder = 'Selecione',
      label,
      hint,
      error,
      disabled = false,
      required = false,
      searchable = false,
      className,
      testID,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const selectId = useId();
    const filteredOptions = searchable && searchQuery
      ? options.filter(opt =>
          opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : options;

    const handleSelect = (optionValue: string) => {
      if (!disabled) {
        onChange(optionValue);
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    const handleClear = () => {
      if (!disabled) {
        onChange('');
        setIsOpen(false);
      }
    };

    const selectedOption = options.find(opt => opt.value === value);

    return (
      <View style={styles.container} testID={testID}>
        {label && (
          <UIText className="text-body-sm font-medium text-fg mb-1" style={styles.label}>
            {label} {required && <Text style={styles.required}>*</Text>}
          </UIText>
        )}

        <TouchableOpacity
          ref={ref as any}
          onPress={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          style={cn(styles.selectWrapper, error && styles.selectError, disabled && styles.selectDisabled, className)}
          activeOpacity={0.8}
        >
          <View style={styles.selectContent}>
            <UIText
              className={cn(
                'text-body-md',
                value ? 'text-fg' : 'text-fg-muted',
                disabled && 'text-fg-muted'
              )}
              style={styles.selectText}
              numberOfLines={1}
            >
              {value ? selectedOption?.label : placeholder}
            </UIText>
            {value && !disabled && (
              <TouchableOpacity onPress={handleClear} style={styles.clearBtn} activeOpacity={0.7}>
                <X className="w-4 h-4 text-fg-muted" />
              </TouchableOpacity>
            )}
            <UIText className={cn('text-fg-muted', isOpen ? 'rotate-180' : '')} style={styles.chevron}>
              <ChevronDown className="w-5 h-5" />
            </UIText>
          </View>
        </TouchableOpacity>

        {hint && !error && (
          <UIText className="text-body-xs text-fg-muted mt-1" style={styles.hint}>{hint}</UIText>
        )}
        {error && <UIText className="text-body-xs text-error mt-1" style={styles.errorText}>{error}</UIText>}

        <Modal
          visible={isOpen}
          onRequestClose={() => setIsOpen(false)}
          transparent
          animationType="fade"
        >
          <TouchableOpacity onPress={() => setIsOpen(false)} style={styles.modalOverlay} activeOpacity={0.7} />
          <View style={styles.modalContent}>
            {searchable && (
              <View style={styles.searchWrapper}>
                <Search className="w-5 h-5 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus
                />
              </View>
            )}
            <FlatList
              data={filteredOptions}
              keyExtractor={item => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleSelect(item.value)}
                  disabled={item.disabled}
                  style={cn(
                    styles.option,
                    value === item.value && styles.optionSelected,
                    item.disabled && styles.optionDisabled
                  )}
                  activeOpacity={0.7}
                >
                  <UIText
                    className={cn(
                      'text-body-md',
                      value === item.value ? 'text-accent-text font-medium' : 'text-fg',
                      item.disabled && 'text-fg-muted'
                    )}
                    style={styles.optionText}
                  >
                    {item.label}
                  </UIText>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyOption}>
                  <UIText className="text-body-md text-fg-muted">Nenhuma opção encontrada</UIText>
                </View>
              }
              maxHeight={300}
            />
          </View>
        </Modal>
      </View>
    );
  }
);

Select.displayName = 'Select';

import { useState } from 'react';

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { flexDirection: 'row', alignItems: 'center' },
  required: { color: '#F4743B' },
  selectWrapper: {
    backgroundColor: '#F9FBF2',
    borderWidth: 1,
    borderColor: '#E3E6DA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 48,
  },
  selectError: { borderColor: '#F4743B' },
  selectDisabled: { opacity: 0.6, backgroundColor: '#EFF1E6' },
  selectContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { flex: 1, marginRight: 8 },
  clearBtn: { padding: 4 },
  chevron: { marginLeft: 8 },
  hint: { marginLeft: 4 },
  errorText: { marginLeft: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(28, 26, 24, 0.5)' },
  modalContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F9FBF2',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  searchWrapper: { position: 'relative', padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  searchInput: { paddingLeft: 36, paddingRight: 12, paddingVertical: 10, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E3E6DA', fontSize: 16 },
  option: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E3E6DA' },
  optionSelected: { backgroundColor: '#FDE3D6' },
  optionDisabled: { opacity: 0.5 },
  optionText: { },
  emptyOption: { padding: 24, alignItems: 'center' },
});