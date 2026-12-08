// Suburb dropdown (S2, S8): active suburbs only (BR13)
import { ChevronDown } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Suburb } from '@/lib/types';

export function SuburbPicker({
  value,
  onChange,
  error,
}: {
  value: string | null;
  onChange: (id: string) => void;
  error?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [suburbs, setSuburbs] = useState<Suburb[]>([]);

  useEffect(() => {
    supabase
      .from('suburbs')
      .select('*')
      .order('name')
      .then(({ data }) => setSuburbs((data as Suburb[]) ?? []));
  }, []);

  const selected = suburbs.find((s) => s.id === value);
  const active = suburbs.filter((s) => s.is_active);

  return (
    <View className="mb-4">
      <Text className="mb-1 font-medium text-small text-ink">Suburb</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Suburb, ${selected?.name ?? 'Choose your suburb'}`}
        onPress={() => setOpen(true)}
        className={`min-h-12 flex-row items-center rounded-lg bg-white px-3 ${error ? 'border-2 border-danger' : 'border border-line'}`}
      >
        <Text className={`flex-1 text-body ${selected ? 'text-ink' : 'text-muted'}`}>{selected?.name ?? 'Choose your suburb'}</Text>
        <ChevronDown size={20} color={colors.muted} />
      </Pressable>
      {error ? <Text className="mt-1 text-small text-danger">{error}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <Pressable className="flex-1" onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <SafeAreaView edges={['bottom']} className="max-h-96 w-full max-w-[480px] self-center rounded-t-2xl bg-white">
            {/* Padding on an inner View: on web, SafeAreaView replaces className padding with its own */}
            <View className="flex-shrink px-4 pt-4">
              <Text className="mb-2 font-bold text-heading text-ink">Choose your suburb</Text>
              <FlatList
                data={active}
                keyExtractor={(s) => s.id}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: item.id === value }}
                    onPress={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                    className="min-h-12 justify-center border-b border-line"
                  >
                    <Text className={`text-body ${item.id === value ? 'font-semibold text-teal' : 'text-ink'}`}>{item.name}</Text>
                  </Pressable>
                )}
              />
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
