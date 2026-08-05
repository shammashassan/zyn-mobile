import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, FlatList, Platform, PermissionsAndroid } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Bluetooth, Printer as PrinterIcon, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { PrinterService } from '@/services/printer.service';
import type { DiscoveredPrinter } from '@/lib/thermal-printer';
import { cn } from '@/lib/utils';
import { AlertModal, type AlertType } from '@/components/shared/alert-modal';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation } from '@/lib/i18n';
import { withLockSuppression } from '@/stores/appLockStore';

async function ensureBluetoothPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version >= 31) {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);
    return (
      granted['android.permission.BLUETOOTH_SCAN'] === 'granted' &&
      granted['android.permission.BLUETOOTH_CONNECT'] === 'granted' &&
      granted['android.permission.ACCESS_FINE_LOCATION'] === 'granted'
    );
  }
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return granted === 'granted';
}

export default function PrinterSetup() {
  const { t } = useTranslation();
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const savedAddress = settings?.[SETTINGS_KEYS.thermalPrinterAddress] ?? null;

  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<DiscoveredPrinter[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualAddr, setManualAddr] = useState('');

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    type?: AlertType;
  }>({ visible: false, title: '' });

  function showAlert(title: string, message?: string, type: AlertType = 'info') {
    setAlertConfig({ visible: true, title, message, type });
  }

  async function scan() {
    setScanning(true);
    try {
      const found = await withLockSuppression(async () => {
        const ok = await ensureBluetoothPermission();
        if (!ok) {
          showAlert(t('printer.permissionNeeded'), t('printer.permissionNeededMsg'), 'warning');
          return [] as DiscoveredPrinter[];
        }
        return PrinterService.scanDevices();
      });
      setDevices(found);
      if (found.length === 0) {
        showAlert(t('printer.noPrintersFoundTitle'), t('printer.noPrintersFoundMsg'), 'info');
      }
    } catch (e) {
      showAlert(t('printer.scanFailed'), e instanceof Error ? e.message : t('printer.scanFailedMsg'), 'danger');
    } finally {
      setScanning(false);
    }
  }

  async function connect(device: DiscoveredPrinter) {
    setConnecting(device.address);
    try {
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.thermalPrinterAddress]: device.address });
      showAlert(t('printer.printerConnected'), t('printer.printerConnectedMsg', { name: device.name }), 'success');
    } catch (e) {
      showAlert(t('printer.connectionFailed'), e instanceof Error ? e.message : t('printer.connectionFailedMsg'), 'danger');
    } finally {
      setConnecting(null);
    }
  }

  async function testPrint() {
    if (!savedAddress) return;
    setTesting(true);
    try {
      await PrinterService.printTestPage(savedAddress);
      showAlert(t('printer.testPageSent'), t('printer.testPageSentMsg'), 'success');
    } catch (e) {
      showAlert(t('printer.printFailed'), e instanceof Error ? e.message : t('printer.printFailedMsg'), 'danger');
    } finally {
      setTesting(false);
    }
  }

  async function forget() {
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.thermalPrinterAddress]: null });
  }

  async function connectManualAddress(rawAddr: string) {
    let clean = rawAddr.trim();
    if (!clean) return;
    if (!clean.startsWith('bt:') && !clean.startsWith('ble:')) {
      clean = `bt:${clean}`;
    }
    await connect({ address: clean, name: `${t('printer.thermalPrinter')} (${clean})`, paired: true });
  }

  return (
    <Screen>
      <PageHeader
        title={t('printer.title')}
        subtitle={t('printer.subtitleConfig')}
        showBack
      />

      <View className="px-4 pt-4">
        {savedAddress && (
          <View className="p-4 rounded-2xl bg-primary/10 border border-primary/25 mb-4">
            <View className="flex-row items-center gap-3">
              <Icon as={CheckCircle2} size={24} className="text-primary" />
              <View className="flex-1">
                <Text className="font-bold text-base text-foreground">{t('printer.defaultActive')}</Text>
                <Text className="text-xs text-muted-foreground font-mono mt-0.5">{savedAddress}</Text>
              </View>
            </View>
            <View className="flex-row gap-2 mt-4">
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-10 border-primary/30 bg-primary/15 active:bg-primary/25"
                onPress={testPrint}
                loading={testing}
              >
                <Text className="text-xs font-semibold text-primary">{t('printer.printTestPage')}</Text>
              </Button>
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-10 border-destructive/30 bg-destructive/10 active:bg-destructive/20"
                onPress={forget}
              >
                <Text className="text-xs font-semibold text-destructive">{t('printer.disconnect')}</Text>
              </Button>
            </View>
          </View>
        )}

        <Button onPress={scan} loading={scanning} className="mb-3 rounded-2xl h-12 bg-primary active:opacity-90 shadow-sm">
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Bluetooth} size={18} className="text-primary-foreground" />
            <Text className="font-bold text-primary-foreground">{t('printer.scanBluetoothPrinters')}</Text>
          </View>
        </Button>

        <Pressable onPress={() => setShowManual(!showManual)} className="mb-4 py-1 self-center">
          <Text className="text-xs text-primary text-center font-semibold">
            {showManual ? t('printer.hideManual') : t('printer.cantFindPrinter')}
          </Text>
        </Pressable>

        {showManual && (
          <Card className="mb-4 p-4 rounded-card border-dashed border-border bg-card">
            <Text className="font-bold text-sm text-foreground mb-1">{t('printer.manualMacAddress')}</Text>
            <Text className="text-muted-foreground text-xs mb-3">
              {t('printer.findMacAddressNote')}
            </Text>
            <Input
              value={manualAddr}
              onChangeText={setManualAddr}
              placeholder={t('printer.macPlaceholder')}
              autoCapitalize="characters"
              className="mb-3 rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
            <Button
              onPress={() => connectManualAddress(manualAddr)}
              disabled={!manualAddr.trim()}
              className="w-full rounded-xl h-11 bg-primary"
            >
              <Text className="font-semibold text-primary-foreground">{t('printer.connectPrinterAddress')}</Text>
            </Button>
          </Card>
        )}
      </View>

      <FlatList
        data={devices}
        keyExtractor={(d) => d.address}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !scanning ? (
            <Card className="items-center py-10 px-4 rounded-card bg-card border border-border mt-2">
              <View className="h-12 w-12 rounded-full bg-muted items-center justify-center mb-3">
                <Icon as={PrinterIcon} size={24} className="text-muted-foreground" />
              </View>
              <Text className="text-sm font-semibold text-foreground text-center">
                {t('printer.noPrintersDiscovered')}
              </Text>
              <Text className="text-xs text-muted-foreground text-center mt-1 max-w-[280px]">
                {t('printer.scanHint')}
              </Text>
            </Card>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => connect(item)}
            disabled={connecting === item.address}
            className="mb-2.5 active:opacity-95"
          >
            <View
              className={cn(
                'p-4 rounded-2xl border flex-row items-center justify-between',
                item.address === savedAddress
                  ? 'border-primary/40 bg-primary/10'
                  : 'border-border bg-card shadow-sm',
              )}
            >
              <View className="flex-1 mr-2">
                <Text className="font-bold text-sm text-foreground">{item.name}</Text>
                <Text className="text-muted-foreground text-xs mt-0.5 font-mono">
                  {item.paired ? t('printer.paired') : t('printer.nearby')} • {item.address}
                </Text>
              </View>
              {connecting === item.address ? (
                <Text className="text-muted-foreground text-xs font-medium">{t('printer.connecting')}</Text>
              ) : item.address === savedAddress ? (
                <Icon as={CheckCircle2} size={20} className="text-primary" />
              ) : (
                <Text className="text-primary text-xs font-extrabold uppercase">{t('printer.connect')}</Text>
              )}
            </View>
          </Pressable>
        )}
      />

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={() => setAlertConfig((c) => ({ ...c, visible: false }))}
      />
    </Screen>
  );
}
