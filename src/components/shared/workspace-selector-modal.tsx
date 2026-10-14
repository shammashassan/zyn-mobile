import * as React from 'react';
import {
  Modal,
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import {
  Building2,
  ChevronRight,
  X,
  Smartphone,
  Sparkles,
  Check,
} from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card } from '@/components/ui/card';
import { type WorkspaceOption } from '@/services/subscription.service';
import { cn } from '@/lib/utils';

export interface WorkspaceSelectorModalProps {
  visible: boolean;
  workspaces: WorkspaceOption[];
  accountEmail?: string;
  onSelectWorkspace: (workspace: WorkspaceOption) => void;
  onClose: () => void;
  loading?: boolean;
  selectedWorkspaceId?: string;
}

export function WorkspaceSelectorModal({
  visible,
  workspaces,
  accountEmail,
  onSelectWorkspace,
  onClose,
  loading = false,
  selectedWorkspaceId,
}: WorkspaceSelectorModalProps) {
  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/60 px-5">
        <View className="w-full max-w-sm max-h-[85%] rounded-3xl border border-border bg-card p-5 shadow-2xl flex-col">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <View className="h-10 w-10 rounded-2xl bg-primary/10 border border-primary/20 items-center justify-center shrink-0">
                <Icon as={Building2} size={22} className="text-primary" />
              </View>
              <View className="flex-1">
                <Text className="font-black text-base text-foreground leading-tight">
                  Select Store Workspace
                </Text>
                {accountEmail ? (
                  <Text className="text-[11px] text-muted-foreground truncate" numberOfLines={1}>
                    {accountEmail}
                  </Text>
                ) : (
                  <Text className="text-[11px] text-muted-foreground">
                    Multiple stores available
                  </Text>
                )}
              </View>
            </View>
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="p-1 rounded-full active:bg-muted/40"
            >
              <Icon as={X} size={18} className="text-muted-foreground" />
            </Pressable>
          </View>

          <Text className="text-xs text-muted-foreground mb-4 leading-relaxed">
            Choose which store to connect this POS terminal to. Terminal configuration and catalog will sync automatically.
          </Text>

          {/* Workspaces Scrollable List */}
          <ScrollView
            className="flex-shrink"
            contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
            showsVerticalScrollIndicator={false}
          >
            {workspaces.map((ws) => {
              const isSelected = selectedWorkspaceId === ws.organizationId;
              const isFull = ws.slotsUsed >= ws.totalSlots;

              return (
                <Pressable
                  key={ws.organizationId}
                  disabled={loading}
                  onPress={() => onSelectWorkspace(ws)}
                  className={cn(
                    'p-3.5 rounded-2xl border transition-all active:scale-[0.98]',
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-border bg-background hover:bg-muted/30'
                  )}
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3 flex-1 min-w-0">
                      <View
                        className={cn(
                          'w-9 h-9 rounded-xl items-center justify-center shrink-0',
                          isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted/60'
                        )}
                      >
                        {isSelected ? (
                          <Icon as={Check} size={18} className="text-primary-foreground" />
                        ) : (
                          <Icon as={Building2} size={18} className="text-foreground" />
                        )}
                      </View>

                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-center gap-1.5 flex-wrap">
                          <Text
                            className="font-bold text-sm text-foreground truncate"
                            numberOfLines={1}
                          >
                            {ws.name}
                          </Text>
                          {ws.slug ? (
                            <Text className="font-mono text-[10px] text-muted-foreground">
                              /{ws.slug}
                            </Text>
                          ) : null}
                        </View>

                        <View className="flex-row items-center gap-2 mt-1 flex-wrap">
                          <View className="px-1.5 py-0.5 rounded bg-muted">
                            <Text className="text-[10px] font-semibold text-muted-foreground">
                              {ws.planName}
                            </Text>
                          </View>
                          {ws.currency && (
                            <View className="px-1.5 py-0.5 rounded bg-muted/60">
                              <Text className="text-[10px] font-mono text-muted-foreground">
                                {ws.currency}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>

                    <View className="items-end shrink-0 pl-1">
                      {loading && isSelected ? (
                        <ActivityIndicator size="small" />
                      ) : (
                        <View className="items-end gap-1">
                          <View
                            className={cn(
                              'flex-row items-center gap-1 px-2 py-0.5 rounded-full border',
                              isFull
                                ? 'border-amber-500/30 bg-amber-500/10'
                                : 'border-primary/30 bg-primary/10'
                            )}
                          >
                            <Icon
                              as={Smartphone}
                              size={10}
                              className={isFull ? 'text-amber-500' : 'text-primary'}
                            />
                            <Text
                              className={cn(
                                'text-[10px] font-bold',
                                isFull ? 'text-amber-500' : 'text-primary'
                              )}
                            >
                              {ws.slotsUsed}/{ws.totalSlots}
                            </Text>
                          </View>
                          <Icon
                            as={ChevronRight}
                            size={14}
                            className="text-muted-foreground/60 mr-1"
                          />
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Footer Action */}
          <View className="mt-4 pt-3 border-t border-border flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              onPress={onClose}
              disabled={loading}
              className="w-full rounded-2xl h-11 border-border"
            >
              <Text className="font-semibold text-xs text-foreground">
                Cancel
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
