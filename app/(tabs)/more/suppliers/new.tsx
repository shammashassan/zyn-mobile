import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { X } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateSupplier } from '@/hooks/useSuppliers';

export default function NewSupplier() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createSupplier = useCreateSupplier();

  async function submit() {
    if (!name.trim()) {
      setError('Supplier name is required');
      return;
    }
    const supplier = await createSupplier.mutateAsync({
      name: name.trim(),
      phone: phone.trim() || null,
      contactPerson: contactPerson.trim() || null,
      address: address.trim() || null,
      email: null,
      notes: null,
    });
    router.replace(`/more/suppliers/${supplier.id}`);
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">New Supplier</Text>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/more/suppliers');
            }
          }}
          className="p-2"
        >
          <X size={20} color={isDark ? '#94a3b8' : '#64748b'} />
        </Pressable>
      </View>
      <ScrollScreen contentContainerClassName="px-4">
        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Name *</Text>
        <Input value={name} onChangeText={setName} placeholder="Supplier name" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Contact Person</Text>
        <Input value={contactPerson} onChangeText={setContactPerson} className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Phone</Text>
        <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Address</Text>
        <Input value={address} onChangeText={setAddress} className="mb-4" />

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}

        <Button onPress={submit} loading={createSupplier.isPending}>
          <Text>Save Supplier</Text>
        </Button>
      </ScrollScreen>
    </Screen>
  );
}
