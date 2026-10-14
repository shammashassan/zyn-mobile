import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  Upload,
  AlertTriangle,
  Cloud,
  CloudUpload,
  RefreshCw,
  Clock,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AlertModal, type AlertType } from '@/components/shared/alert-modal';
import { PageHeader } from '@/components/shared/page-header';
import * as backupService from '@/services/backup.service';
import { useTranslation } from '@/lib/i18n';
import { withLockSuppression } from '@/stores/appLockStore';

export default function BackupScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Local backup states
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [backupData, setBackupData] = useState<{ uri: string; filename: string } | null>(null);

  // Cloud backup states
  const {
    data: cloudBackups = [],
    isLoading: loadingCloudBackups,
    refetch: refetchCloudBackups,
  } = useQuery<backupService.CloudBackupSummary[]>({
    queryKey: ['cloudBackups'],
    queryFn: async () => {
      const res = await backupService.fetchCloudBackups();
      if (res.success && res.backups) {
        return res.backups;
      }
      return [];
    },
  });
  const [uploadingCloud, setUploadingCloud] = useState(false);
  const [restoringCloudId, setRestoringCloudId] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    type?: AlertType;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
  }>({ visible: false, title: '', onConfirm: () => {} });

  const showAlert = (
    title: string,
    message?: string,
    type: AlertType = 'info',
    confirmText = t('common.ok'),
    onConfirm?: () => void,
    cancelText?: string,
    onCancel?: () => void,
  ) => {
    setModalState({
      visible: true,
      title,
      message,
      type,
      confirmText,
      cancelText,
      onConfirm: () => {
        setModalState((prev) => ({ ...prev, visible: false }));
        onConfirm?.();
      },
      onCancel: onCancel
        ? () => {
            setModalState((prev) => ({ ...prev, visible: false }));
            onCancel();
          }
        : undefined,
    });
  };

  async function handleCloudBackup() {
    setUploadingCloud(true);
    try {
      const res = await backupService.uploadBackupToCloud();
      if (!res.success) {
        showAlert(t('backup.cloudBackupFailed'), res.error || t('backup.couldNotUploadCloud'), 'danger');
      } else {
        showAlert(t('backup.cloudBackupComplete'), t('backup.cloudBackupSuccessMsg'), 'success');
        await refetchCloudBackups();
      }
    } catch (e) {
      showAlert(t('backup.cloudBackupFailed'), e instanceof Error ? e.message : t('backup.couldNotUploadCloud'), 'danger');
    } finally {
      setUploadingCloud(false);
    }
  }

  function confirmRestoreCloudBackup(backup: backupService.CloudBackupSummary) {
    const totalRows = Object.values(backup.tableCounts || {}).reduce((a, b) => a + b, 0);
    const dateFormatted = new Date(backup.createdAt).toLocaleString();
    const counterLabel = backup.counterName || (backup.counterNumber ? t('backup.counterBadge', { number: backup.counterNumber }) : t('backup.defaultRegister'));
    const deviceLabel = backup.deviceName || t('backup.posTerminal');

    showAlert(
      t('backup.restoreCloudConfirmTitle'),
      t('backup.restoreCloudConfirmMsg', { counter: counterLabel, device: deviceLabel, date: dateFormatted, count: totalRows }),
      'danger',
      t('backup.restoreSnapshot'),
      async () => {
        setRestoringCloudId(backup.id);
        try {
          const res = await backupService.restoreBackupFromCloud(backup.id);
          if (!res.success) {
            showAlert(t('backup.restoreFailed'), res.error || t('backup.couldNotRestoreBackup'), 'danger');
          } else {
            await queryClient.invalidateQueries();
            showAlert(t('backup.cloudRestoreComplete'), t('backup.cloudRestoreSuccessMsg'), 'success', t('common.ok'), () => {
              router.replace('/(tabs)');
            });
          }
        } catch (e) {
          showAlert(t('backup.restoreFailed'), e instanceof Error ? e.message : t('backup.couldNotRestoreBackup'), 'danger');
        } finally {
          setRestoringCloudId(null);
        }
      },
      t('common.cancel'),
    );
  }

  async function handleExport() {
    setExporting(true);
    try {
      const uri = await backupService.exportBackup();
      const filename = uri.split('/').pop() || 'zynmobile-backup.json';
      setBackupData({ uri, filename });
      setExporting(false);
      setExportModalVisible(true);
    } catch (e) {
      setExporting(false);
      showAlert(t('backup.exportFailed'), e instanceof Error ? e.message : t('backup.couldNotCreateBackup'), 'danger');
    }
  }

  async function handleImport() {
    const result = await withLockSuppression(() => DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true }));
    if (result.canceled || !result.assets[0]) return;

    setImporting(true);
    try {
      const backup = await backupService.readBackupFile(result.assets[0].uri);
      const rowCount = Object.values(backup.tables).reduce((sum, rows) => sum + rows.length, 0);
      const businessName = backup.businessName ?? t('backup.unnamedBusiness');
      const dateStr = new Date(backup.exportedAt).toLocaleDateString();

      showAlert(
        t('backup.restoreConfirmTitle'),
        t('backup.restoreConfirmMsg', { businessName, count: rowCount, date: dateStr }),
        'danger',
        t('backup.restore'),
        async () => {
          try {
            await backupService.restoreBackup(backup);
            await queryClient.invalidateQueries();
            showAlert(t('backup.restoreComplete'), t('backup.dataRestoredMsg'), 'success', t('common.ok'), () => {
              router.replace('/(tabs)');
            });
          } catch (e) {
            showAlert(t('backup.restoreFailed'), e instanceof Error ? e.message : t('backup.couldNotRestoreBackup'), 'danger');
          } finally {
            setImporting(false);
          }
        },
        t('common.cancel'),
        () => setImporting(false),
      );
    } catch (e) {
      showAlert(t('backup.invalidBackup'), e instanceof Error ? e.message : t('backup.couldNotReadFile'), 'danger');
      setImporting(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title={t('backup.title')}
        subtitle={t('backup.subtitle')}
        showBack
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-4 pb-12">
        {/* ── Zyn Suite Cloud Backup Card ── */}
        <Card className="p-4 rounded-3xl bg-card border border-primary/30 mb-5 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View className="p-2 rounded-xl bg-primary/10">
                <Icon as={Cloud} size={20} className="text-primary" />
              </View>
              <View>
                <Text className="font-bold text-base text-foreground">{t('backup.cloudBackupTitle')}</Text>
                <Text className="text-xs text-muted-foreground">{t('backup.cloudBackupSubtitle')}</Text>
              </View>
            </View>
            <Pressable
              onPress={() => refetchCloudBackups()}
              disabled={loadingCloudBackups}
              className="p-2 rounded-xl bg-muted active:opacity-70"
            >
              <Icon as={RefreshCw} size={16} className={loadingCloudBackups ? 'text-primary animate-spin' : 'text-muted-foreground'} />
            </Pressable>
          </View>

          <Text className="text-muted-foreground text-xs mb-4 leading-relaxed mt-1">
            {t('backup.cloudBackupDescription')}
          </Text>

          <Button
            onPress={handleCloudBackup}
            loading={uploadingCloud}
            className="rounded-2xl h-12 bg-primary active:opacity-90 shadow-sm mb-4"
          >
            <View className="flex-row items-center justify-center gap-2">
              <Icon as={CloudUpload} size={18} className="text-primary-foreground" />
              <Text className="text-primary-foreground font-bold">{t('backup.backupToCloudNow')}</Text>
            </View>
          </Button>

          {/* Recent Cloud Snapshots List */}
          <View className="pt-3 border-t border-border/40">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              {t('backup.recentCloudSnapshots')} ({cloudBackups.length})
            </Text>

            {loadingCloudBackups && cloudBackups.length === 0 ? (
              <View className="py-4 items-center justify-center">
                <ActivityIndicator size="small" />
              </View>
            ) : cloudBackups.length === 0 ? (
              <View className="py-3 px-3 rounded-2xl bg-muted/40 items-center justify-center">
                <Text className="text-xs text-muted-foreground">{t('backup.noCloudBackups')}</Text>
              </View>
            ) : (
              <View className="flex-col gap-2">
                {cloudBackups.slice(0, 3).map((item) => {
                  const isRestoringThis = restoringCloudId === item.id;
                  const dateStr = new Date(item.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const totalRows = Object.values(item.tableCounts || {}).reduce((a, b) => a + b, 0);

                  return (
                    <View
                      key={item.id}
                      className="p-3 rounded-2xl bg-muted/30 border border-border/40 flex-row items-center justify-between"
                    >
                      <View className="flex-1 mr-2">
                        <View className="flex-row items-center gap-1.5 flex-wrap">
                          <Icon as={Clock} size={13} className="text-muted-foreground" />
                          <Text className="text-xs font-bold text-foreground">{dateStr}</Text>
                          {(item.counterName || item.counterNumber) && (
                            <View className="px-1.5 py-0.5 rounded-md bg-primary/10">
                              <Text className="text-[10px] font-medium text-primary">
                                {item.counterName || (item.counterNumber != null ? t('backup.counterBadge', { number: item.counterNumber }) : '')}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text className="text-[11px] text-muted-foreground mt-0.5" numberOfLines={1}>
                          {item.deviceName ? `${item.deviceName} • ` : ''}{item.businessName} • {t('backup.recordsCount', { count: totalRows })} • {(item.backupSize / 1024).toFixed(1)} KB
                        </Text>
                      </View>

                      <Button
                        variant="outline"
                        size="sm"
                        onPress={() => confirmRestoreCloudBackup(item)}
                        loading={isRestoringThis}
                        className="rounded-xl h-8 px-3 border-primary/30"
                      >
                        <Text className="text-xs font-semibold text-primary">{t('backup.restore')}</Text>
                      </Button>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </Card>

        {/* ── Local Export Backup ── */}
        <Card className="p-4 rounded-3xl bg-card border border-border mb-4 shadow-sm">
          <View className="flex-row items-center gap-2 mb-2">
            <Icon as={Download} size={18} className="text-primary" />
            <Text className="font-bold text-base text-foreground">{t('backup.exportBackup')}</Text>
          </View>
          <Text className="text-muted-foreground text-xs mb-4 leading-relaxed">
            {t('backup.exportDescription')}
          </Text>
          <Button onPress={handleExport} loading={exporting} className="rounded-2xl h-12 bg-muted border border-border active:opacity-90">
            <View className="flex-row items-center justify-center gap-2">
              <Icon as={Download} size={18} className="text-foreground" />
              <Text className="text-foreground font-bold">{t('backup.exportBackupFile')}</Text>
            </View>
          </Button>
        </Card>

        {/* ── Local Restore Backup ── */}
        <Card className="p-4 rounded-3xl bg-card border border-border mb-4 shadow-sm">
          <View className="flex-row items-center gap-2 mb-2">
            <Icon as={Upload} size={18} className="text-primary" />
            <Text className="font-bold text-base text-foreground">{t('backup.restoreBackup')}</Text>
          </View>
          <Text className="text-muted-foreground text-xs mb-4 leading-relaxed">
            {t('backup.restoreDescription')}
          </Text>
          <Button
            variant="outline"
            onPress={handleImport}
            loading={importing}
            className="rounded-2xl h-12 border-border active:opacity-90"
          >
            <View className="flex-row items-center justify-center gap-2">
              <Icon as={Upload} size={18} className="text-primary" />
              <Text className="text-foreground font-bold">{t('backup.chooseFileToRestore')}</Text>
            </View>
          </Button>
        </Card>

        {/* Warning Notice */}
        <View className="flex-row items-start gap-2.5 p-3.5 rounded-2xl bg-warning/10 border border-warning/20">
          <Icon as={AlertTriangle} size={18} className="text-warning mt-0.5" />
          <Text className="text-warning text-xs leading-relaxed flex-1">
            {t('backup.warningNotice')}
          </Text>
        </View>
      </ScrollView>

      {/* Custom Export Options Modal */}
      <Modal transparent visible={exportModalVisible} animationType="fade" onRequestClose={() => setExportModalVisible(false)}>
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl">
            <Text className="text-xl font-bold mb-2 text-foreground text-center">{t('backup.exportOptionsTitle')}</Text>
            <Text className="text-sm text-muted-foreground mb-6 leading-5 text-center px-2">{t('backup.exportOptionsMessage')}</Text>

            <View className="flex-col gap-3">
              <Button
                onPress={async () => {
                  setExportModalVisible(false);
                  if (!backupData) return;
                  setExporting(true);
                  try {
                    await withLockSuppression(() => backupService.saveBackupToDevice(backupData.uri, backupData.filename));
                    showAlert(t('common.success'), t('backup.savedSuccessfully'), 'success');
                  } catch (e) {
                    if (e instanceof Error && e.message.includes('Permission denied')) return;
                    showAlert(t('common.error'), e instanceof Error ? e.message : t('backup.errorSavingBackup'), 'danger');
                  } finally {
                    setExporting(false);
                  }
                }}
                className="w-full"
              >
                <Text>{t('backup.saveToDevice')}</Text>
              </Button>
              
              <Button
                variant="secondary"
                onPress={async () => {
                  setExportModalVisible(false);
                  if (backupData) {
                    await withLockSuppression(() => backupService.shareBackup(backupData.uri));
                  }
                }}
                className="w-full"
              >
                <Text>{t('backup.shareBackupOption')}</Text>
              </Button>
              
              <Button
                variant="ghost"
                onPress={() => setExportModalVisible(false)}
                className="w-full mt-1"
              >
                <Text className="text-muted-foreground">{t('common.cancel')}</Text>
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      <AlertModal
        visible={modalState.visible}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
        onConfirm={modalState.onConfirm}
        onCancel={modalState.onCancel ?? (() => setModalState((prev) => ({ ...prev, visible: false })))}
      />
    </Screen>
  );
}
