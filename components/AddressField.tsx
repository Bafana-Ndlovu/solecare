// Street address with suggestions (S2 Sign up, S8 Profile). Typing still works if suggestions fail.
import { MapPin } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type TextInputProps } from 'react-native';

import { Field } from '@/components/ui';
import { matchSuburb, MIN_QUERY, searchAddresses, type AddressSuggestion } from '@/lib/address';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Suburb } from '@/lib/types';

const DEBOUNCE_MS = 350;

export function AddressField({
  value,
  onChangeText,
  onSuburbFound,
  error,
  onBlur,
  placeholder,
}: {
  value: string;
  onChangeText: (street: string) => void;
  /** Called with a suburb id when the chosen address is in an active SoleCare suburb */
  onSuburbFound?: (suburbId: string) => void;
  error?: string | null;
  onBlur?: TextInputProps['onBlur'];
  placeholder?: string;
}) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  // Only search after the user types, not for the value loaded from their profile
  const [typed, setTyped] = useState(false);
  const picked = useRef(false);

  useEffect(() => {
    if (!typed || picked.current || value.trim().length < MIN_QUERY) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchAddresses(value, controller.signal).then((list) => {
        if (!controller.signal.aborted) setSuggestions(list);
      });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, typed]);

  const choose = async (s: AddressSuggestion) => {
    picked.current = true;
    setSuggestions([]);
    onChangeText(s.street);
    if (!onSuburbFound || s.places.length === 0) return;
    const { data } = await supabase.from('suburbs').select('*');
    const hit = matchSuburb(s.places, (data as Suburb[]) ?? []);
    if (hit) onSuburbFound(hit.id);
  };

  const showList = suggestions.length > 0 && value.trim().length >= MIN_QUERY;

  return (
    <View>
      <Field
        label="Street address"
        placeholder={placeholder}
        value={value}
        onChangeText={(text) => {
          picked.current = false;
          setTyped(true);
          if (text.trim().length < MIN_QUERY) setSuggestions([]);
          onChangeText(text);
        }}
        onBlur={onBlur}
        error={error}
        maxLength={80}
        autoComplete="street-address"
      />
      {showList ? (
        <View accessibilityLabel="Address suggestions" className="-mt-3 mb-4 overflow-hidden rounded-lg border border-line bg-white">
          {suggestions.map((s) => (
            <Pressable
              key={`${s.street}|${s.area}`}
              accessibilityRole="button"
              accessibilityLabel={s.area ? `${s.street}, ${s.area}` : s.street}
              onPress={() => choose(s)}
              className="min-h-12 flex-row items-center border-b border-line px-3 py-2"
            >
              <MapPin size={18} color={colors.muted} />
              <View className="ml-2 flex-1">
                <Text className="text-body text-ink">{s.street}</Text>
                {s.area ? <Text className="text-small text-muted">{s.area}</Text> : null}
              </View>
            </Pressable>
          ))}
          <Text className="px-3 py-1 text-right text-small text-muted">Suggestions © OpenStreetMap</Text>
        </View>
      ) : null}
    </View>
  );
}
