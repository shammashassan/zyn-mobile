import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Download, Upload, AlertTriangle } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as backupService from '@/services/backup.service';

export default function BackupScreen() {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const queryClient = useQueryClient();

  async function handleExport() {
    setExporting(true);
    try {
      const uri = await backupService.exportBackup();
      await backupService.shareBackup(uri);
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not create backup.');
    } finally {
      setExporting(false);
    }
  }

  async function handleImport() {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (result.canceled || !result.assets[0]) return;

    setImporting(true);
    try {
      const backup = await backupService.readBackupFile(result.assets[0].uri);
      const rowCount = Object.values(backup.tables).reduce((sum, rows) => sum + rows.length, 0);

      Alert.alert(
        'Restore this backup?',
        `${backup.businessName ?? 'Unnamed business'} · ${rowCount} records · exported ${new Date(backup.exportedAt).toLocaleDateString()}\n\nThis replaces ALL current data on this device. This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => setImporting(false) },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              try {
                await backupService.restoreBackup(backup);
                queryClient.invalidateQueries();
                Alert.alert('Restore complete', 'Your data has been restored.', [
                  { text: 'OK', onPress: () => router.replace('/(tabs)') },
                ]);
              } catch (e) {
                Alert.alert('Restore failed', e instanceof Error ? e.message : 'Could not restore backup.');
              } finally {
                setImporting(false);
              }
            },
          },
        ],
      );
    } catch (e) {
      Alert.alert('Invalid backup', e instanceof Error ? e.message : 'Could not read this file.');
      setImporting(false);
    }
  }

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color="#0f172a" />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">Backup & Restore</Text>
      </View>

      <View className="px-4">
        <Card className="mb-4">
          <Text className="font-semibold mb-1">Export Backup</Text>
          <Text className="text-neutral-500 text-sm mb-3">
            Save all your data as a JSON file — send it to yourself via WhatsApp, Email, or save to
            Files/Drive.
          </Text>
          <Button onPress={handleExport} loading={exporting}>
            <View className="flex-row items-center gap-2">
              <Download size={16} color="#fff" />
              <Text>Export Backup</Text>
            </View>
          </Button>
        </Card>

        <Card className="mb-4">
          <Text className="font-semibold mb-1">Restore Backup</Text>
          <Text className="text-neutral-500 text-sm mb-3">
            Pick a previously exported JSON file to restore your data.
          </Text>
          <Button variant="outline" onPress={handleImport} loading={importing}>
            <View className="flex-row items-center gap-2">
              <Upload size={16} color="#0f172a" />
              <Text>Choose File to Restore</Text>
            </View>
          </Button>
        </Card>

        <View className="flex-row items-start gap-2 px-2">
          <AlertTriangle size={16} color="#d97706" className="mt-0.5" />
          <Text className="text-neutral-500 text-xs flex-1">
            Restoring a backup replaces every record currently on this device. There is no undo — export
            a fresh backup first if you want to keep the current data too.
          </Text>
        </View>
      </View>
    </Screen>
  );
}
