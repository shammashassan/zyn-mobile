import * as React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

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
        return <Icon as={AlertCircle} size={28} className="text-destructive" />;
      case 'warning':
        return <Icon as={AlertTriangle} size={28} className="text-warning" />;
      case 'success':
        return <Icon as={CheckCircle2} size={28} className="text-primary" />;
      default:
        return <Icon as={Info} size={28} className="text-primary" />;
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel ?? onConfirm}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl">
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={
                  type === 'danger'
                    ? 'p-2 rounded-full bg-destructive/10'
                    : type === 'warning'
                      ? 'p-2 rounded-full bg-warning/10'
                      : type === 'success'
                        ? 'p-2 rounded-full bg-primary/10'
                        : 'p-2 rounded-full bg-primary/10'
                }
              >
                {renderIcon()}
              </View>
              <Text className="text-lg font-bold text-foreground flex-1">{title}</Text>
            </View>
            {onCancel && (
              <Pressable onPress={onCancel} className="p-1 rounded-full active:bg-muted">
                <Icon as={X} size={20} className="text-muted-foreground" />
              </Pressable>
            )}
          </View>

          {message ? <Text className="text-sm text-muted-foreground mb-6 leading-5">{message}</Text> : null}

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
