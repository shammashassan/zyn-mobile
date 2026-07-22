import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateCustomer } from '@/hooks/useCustomers';

export default function NewCustomer() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createCustomer = useCreateCustomer();

  async function submit() {
    if (!name.trim()) {
      setError('Customer name is required');
      return;
    }
    const customer = await createCustomer.mutateAsync({
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      notes: null,
    });
    router.replace(`/more/customers/${customer.id}`);
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New Customer</Text>
        <Pressable onPress={() => router.back()} className="p-2">
          <X size={20} color="#64748b" />
        </Pressable>
      </View>
      <ScrollScreen contentContainerClassName="px-4">
        <Text className="text-sm font-medium mb-2 text-neutral-700">Name *</Text>
        <Input value={name} onChangeText={setName} placeholder="Customer name" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Phone</Text>
        <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Email</Text>
        <Input value={email} onChangeText={setEmail} keyboardType="email-address" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Address</Text>
        <Input value={address} onChangeText={setAddress} className="mb-4" />

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}

        <Button onPress={submit} loading={createCustomer.isPending}>
          <Text>Save Customer</Text>
        </Button>
      </ScrollScreen>
    </Screen>
  );
}
