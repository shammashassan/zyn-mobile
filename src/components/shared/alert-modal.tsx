import * as React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';

export type AlertType = 'info' | 'success' | 'warning' | 'danger';

export interface AlertModalProps {
  visible: boolean;
  title: string;
  message?: string;
  type?: AlertType;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function AlertModal({
  visible,
  title,
  message,
  type = 'info',
  confirmText = 'OK',
  cancelText,
  onConfirm,
  onCancel,
}: AlertModalProps) {
  if (!visible) return null;

  const renderIcon = () => {
    switch (type) {
      case 'danger':
        return <AlertCircle size={28} color="#dc2626" />;
      case 'warning':
        return <AlertTriangle size={28} color="#d97706" />;
      case 'success':
        return <CheckCircle2 size={28} color="#16a34a" />;
      default:
        return <Info size={28} color="#2563eb" />;
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel ?? onConfirm}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View className="w-full max-w-sm rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-xl">
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={
                  type === 'danger'
                    ? 'p-2 rounded-full bg-red-100 dark:bg-red-900/30'
                    : type === 'warning'
                      ? 'p-2 rounded-full bg-amber-100 dark:bg-amber-900/30'
                      : type === 'success'
                        ? 'p-2 rounded-full bg-green-100 dark:bg-green-900/30'
                        : 'p-2 rounded-full bg-blue-100 dark:bg-blue-900/30'
                }
              >
                {renderIcon()}
              </View>
              <Text className="text-lg font-bold flex-1">{title}</Text>
            </View>
            {onCancel && (
              <Pressable onPress={onCancel} className="p-1 rounded-full active:bg-neutral-100 dark:active:bg-neutral-800">
                <X size={20} color="#64748b" />
              </Pressable>
            )}
          </View>

          {message ? <Text className="text-sm text-neutral-600 dark:text-neutral-300 mb-6 leading-5">{message}</Text> : null}

          <View className="flex-row items-center justify-end gap-3 pt-2">
            {cancelText && onCancel && (
              <Button variant="outline" onPress={onCancel} className="flex-1">
                <Text>{cancelText}</Text>
              </Button>
            )}
            <Button
              variant={type === 'danger' ? 'destructive' : 'default'}
              onPress={onConfirm}
              className="flex-1"
            >
              <Text>{confirmText}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
