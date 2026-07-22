import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, FlatList, Alert, Platform, PermissionsAndroid } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Bluetooth, Printer as PrinterIcon, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { PrinterService } from '@/services/printer.service';
import type { DiscoveredPrinter } from '@/lib/thermal-printer';
import { cn } from '@/lib/utils';

async function ensureBluetoothPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version >= 31) {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return (
      granted['android.permission.BLUETOOTH_SCAN'] === 'granted' &&
      granted['android.permission.BLUETOOTH_CONNECT'] === 'granted'
    );
  }
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return granted === 'granted';
}

export default function PrinterSetup() {
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const savedAddress = settings?.[SETTINGS_KEYS.thermalPrinterAddress] ?? null;

  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<DiscoveredPrinter[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  async function scan() {
    const ok = await ensureBluetoothPermission();
    if (!ok) {
      Alert.alert('Permission needed', 'Bluetooth permission is required to find nearby printers.');
      return;
    }
    setScanning(true);
    try {
      const found = await PrinterService.scanDevices();
      setDevices(found);
      if (found.length === 0) {
        Alert.alert('No printers found', 'Make sure your thermal printer is powered on and in range.');
      }
    } catch (e) {
      Alert.alert('Scan failed', e instanceof Error ? e.message : 'Could not scan for devices.');
    } finally {
      setScanning(false);
    }
  }

  async function connect(device: DiscoveredPrinter) {
    setConnecting(device.address);
    try {
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.thermalPrinterAddress]: device.address });
      Alert.alert('Printer connected ✅', `${device.name} is now your default printer.`);
    } catch (e) {
      Alert.alert('Connection failed', e instanceof Error ? e.message : 'Could not save printer.');
    } finally {
      setConnecting(null);
    }
  }

  async function testPrint() {
    if (!savedAddress) return;
    setTesting(true);
    try {
      await PrinterService.printTestPage(savedAddress);
      Alert.alert('Test page sent', 'Check your printer for the test page.');
    } catch (e) {
      Alert.alert('Print failed', e instanceof Error ? e.message : 'Could not reach the printer.');
    } finally {
      setTesting(false);
    }
  }

  async function forget() {
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.thermalPrinterAddress]: null });
  }

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color="#0f172a" />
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
                <Text className="text-neutral-500 text-xs">{savedAddress}</Text>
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

        <Button onPress={scan} loading={scanning} className="mb-4">
          <View className="flex-row items-center gap-2">
            <Bluetooth size={16} color="#fff" />
            <Text>Scan for Bluetooth Printers</Text>
          </View>
        </Button>
      </View>

      <FlatList
        data={devices}
        keyExtractor={(d) => d.address}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !scanning ? (
            <View className="items-center py-10">
              <PrinterIcon size={28} color="#94a3b8" />
              <Text className="text-neutral-500 mt-2 text-center">
                Tap &quot;Scan for Bluetooth Printers&quot; to find nearby devices — supports MUNBYN, HPRT,
                Xprinter, iDPRT and most ESC/POS 58mm/80mm printers.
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
    </Screen>
  );
}
