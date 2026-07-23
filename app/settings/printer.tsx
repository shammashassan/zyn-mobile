import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, FlatList, Alert, Platform, PermissionsAndroid } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Bluetooth, Printer as PrinterIcon, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { PrinterService } from '@/services/printer.service';
import type { DiscoveredPrinter } from '@/lib/thermal-printer';
import { cn } from '@/lib/utils';
import { AlertModal, type AlertType } from '@/components/shared/alert-modal';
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
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const savedAddress = settings?.[SETTINGS_KEYS.thermalPrinterAddress] ?? null;

  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<DiscoveredPrinter[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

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
    const ok = await ensureBluetoothPermission();
    if (!ok) {
      showAlert('Permission needed', 'Bluetooth permission is required to find nearby printers.', 'warning');
      return;
    }
    setScanning(true);
    try {
      const found = await PrinterService.scanDevices();
      setDevices(found);
      if (found.length === 0) {
        showAlert('No printers found', 'Make sure your thermal printer is powered on and in range.', 'info');
      }
    } catch (e) {
      showAlert('Scan failed', e instanceof Error ? e.message : 'Could not scan for devices.', 'danger');
    } finally {
      setScanning(false);
    }
  }

  async function connect(device: DiscoveredPrinter) {
    setConnecting(device.address);
    try {
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.thermalPrinterAddress]: device.address });
      showAlert('Printer connected', `${device.name} is now your default printer.`, 'success');
    } catch (e) {
      showAlert('Connection failed', e instanceof Error ? e.message : 'Could not save printer.', 'danger');
    } finally {
      setConnecting(null);
    }
  }

  async function testPrint() {
    if (!savedAddress) return;
    setTesting(true);
    try {
      await PrinterService.printTestPage(savedAddress);
      showAlert('Test page sent', 'Check your printer for the test page.', 'success');
    } catch (e) {
      showAlert('Print failed', e instanceof Error ? e.message : 'Could not reach the printer.', 'danger');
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
    await connect({ address: clean, name: `Thermal Printer (${clean})`, paired: true });
  }

  const [showManual, setShowManual] = useState(false);
  const [manualAddr, setManualAddr] = useState('');

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">Printer Setup</Text>
      </View>

      <View className="px-4">
        {savedAddress && (
          <Card className="mb-4">
            <View className="flex-row items-center gap-3">
              <CheckCircle2 size={22} color="#16a34a" />
              <View className="flex-1">
                <Text className="font-semibold">Printer Connected</Text>
                <Text className="text-neutral-500 dark:text-neutral-400 text-xs">{savedAddress}</Text>
              </View>
            </View>
            <View className="flex-row gap-2 mt-4">
              <Button variant="outline" className="flex-1" onPress={testPrint} loading={testing}>
                <Text>Print Test Page</Text>
              </Button>
              <Button variant="outline" className="flex-1" onPress={forget}>
                <Text className="text-danger">Forget</Text>
              </Button>
            </View>
          </Card>
        )}

        <Button onPress={scan} loading={scanning} className="mb-3">
          <View className="flex-row items-center gap-2">
            <Bluetooth size={16} color="#fff" />
            <Text>Scan for Bluetooth Printers</Text>
          </View>
        </Button>

        <Pressable onPress={() => setShowManual(!showManual)} className="mb-4 align-self-center">
          <Text className="text-xs text-primary text-center font-medium">
            {showManual ? 'Hide Manual Entry' : 'Can\'t find printer? Enter Bluetooth MAC Address'}
          </Text>
        </Pressable>

        {showManual && (
          <Card className="mb-4 p-4 border-dashed border-neutral-300">
            <Text className="font-medium text-sm mb-1">Manual MAC Address</Text>
            <Text className="text-neutral-500 text-xs mb-3">
              Find the MAC address in Android Settings → Bluetooth → Paired Device Details (e.g. AA:BB:CC:11:22:33)
            </Text>
            <Input
              value={manualAddr}
              onChangeText={setManualAddr}
              placeholder="e.g. 00:11:22:33:44:55"
              autoCapitalize="characters"
              className="mb-3"
            />
            <Button
              onPress={() => connectManualAddress(manualAddr)}
              disabled={!manualAddr.trim()}
              className="w-full"
            >
              <Text>Connect Printer</Text>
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
            <View className="items-center py-8">
              <PrinterIcon size={28} color="#94a3b8" />
              <Text className="text-neutral-500 mt-2 text-center text-sm">
                Tap &quot;Scan for Bluetooth Printers&quot; to find nearby devices — supports MUNBYN, HPRT,
                Xprinter, iDPRT, Helet, and most ESC/POS 58mm/80mm printers.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => connect(item)} disabled={connecting === item.address} className="mb-2">
            <Card className={cn('flex-row items-center justify-between', item.address === savedAddress && 'border-primary')}>
              <View>
                <Text className="font-medium">{item.name}</Text>
                <Text className="text-neutral-500 text-xs">{item.paired ? 'Paired' : 'Nearby'} · {item.address}</Text>
              </View>
              {connecting === item.address ? (
                <Text className="text-neutral-500 text-xs">Connecting…</Text>
              ) : item.address === savedAddress ? (
                <CheckCircle2 size={18} color="#16a34a" />
              ) : (
                <Text className="text-primary text-sm font-medium">Connect</Text>
              )}
            </Card>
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
