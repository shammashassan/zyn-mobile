import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateEmployee } from '@/hooks/useEmployees';
import { cn } from '@/lib/utils';

const SALARY_TYPES = ['monthly', 'weekly', 'daily'] as const;

export default function NewEmployee() {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [salaryType, setSalaryType] = useState<(typeof SALARY_TYPES)[number]>('monthly');
  const [baseSalary, setBaseSalary] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createEmployee = useCreateEmployee();

  async function submit() {
    if (!name.trim()) {
      setError('Employee name is required');
      return;
    }
    if (!baseSalary || parseFloat(baseSalary) <= 0) {
      setError('Enter a base salary');
      return;
    }
    const employee = await createEmployee.mutateAsync({
      name: name.trim(),
      role: role.trim() || null,
      phone: phone.trim() || null,
      salaryType,
      baseSalary: parseFloat(baseSalary),
      joinDate: Date.now(),
      isActive: true,
      notes: null,
    });
    router.replace(`/more/salary/${employee.id}`);
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New Employee</Text>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/more/salary');
            }
          }}
          className="p-2"
        >
          <X size={20} color="#64748b" />
        </Pressable>
      </View>
      <ScrollScreen contentContainerClassName="px-4">
        <Text className="text-sm font-medium mb-2 text-neutral-700">Name *</Text>
        <Input value={name} onChangeText={setName} placeholder="Employee name" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Role</Text>
        <Input value={role} onChangeText={setRole} placeholder="e.g. Cashier" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Phone</Text>
        <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700">Salary Type</Text>
        <View className="flex-row gap-2 mb-4">
          {SALARY_TYPES.map((t) => (
            <Pressable
              key={t}
              onPress={() => setSalaryType(t)}
              className={cn(
                'flex-1 items-center rounded-btn border py-2.5 capitalize',
                salaryType === t ? 'border-primary bg-primary-light' : 'border-border',
              )}
            >
              <Text className={salaryType === t ? 'text-primary font-semibold text-sm' : 'text-sm'}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-sm font-medium mb-2 text-neutral-700">Base Salary *</Text>
        <Input value={baseSalary} onChangeText={setBaseSalary} keyboardType="decimal-pad" className="mb-4" />

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}

        <Button onPress={submit} loading={createEmployee.isPending}>
          <Text>Save Employee</Text>
        </Button>
      </ScrollScreen>
    </Screen>
  );
}
