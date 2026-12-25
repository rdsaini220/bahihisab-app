import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import { useVehicleLookup } from '@/features/billing/api/useBillingApi';
import type { VehicleInfo, VehicleSuggestion, VehicleType } from '@/types/pos';
import { cn } from '@/utils/cn';

const VEHICLE_TYPES: Array<{
  key: VehicleType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'bike', label: 'Bike', icon: 'bicycle-outline' },
  { key: 'auto', label: 'Auto', icon: 'car-sport-outline' },
  { key: 'car', label: 'Car', icon: 'car-outline' },
  { key: 'bus', label: 'Bus', icon: 'bus-outline' },
  { key: 'truck', label: 'Truck', icon: 'cube-outline' },
  { key: 'tractor', label: 'Tractor', icon: 'cog-outline' },
];

interface VehicleDetailsSheetProps {
  visible: boolean;
  initial?: VehicleInfo | null;
  isMechanic?: boolean;
  onClose: () => void;
  onSave: (info: VehicleInfo | null) => void;
}

export const VehicleDetailsSheet: React.FC<VehicleDetailsSheetProps> = ({
  visible,
  initial,
  isMechanic = false,
  onClose,
  onSave,
}) => {
  const { colors } = useTheme();
  const [vehicleType, setVehicleType] = useState<VehicleType>(initial?.vehicle_type ?? 'bike');
  const [vehicleNumber, setVehicleNumber] = useState(initial?.vehicle_number ?? '');
  const [driverName, setDriverName] = useState(initial?.driver_name ?? '');
  const [driverPhone, setDriverPhone] = useState(initial?.driver_phone ?? '');
  const [odometerKm, setOdometerKm] = useState(initial?.odometer_km ?? '');
  const [note, setNote] = useState(initial?.note ?? '');

  useEffect(() => {
    if (!visible) return;
    setVehicleType(initial?.vehicle_type ?? (isMechanic ? 'bike' : 'bus'));
    setVehicleNumber(initial?.vehicle_number ?? '');
    setDriverName(initial?.driver_name ?? '');
    setDriverPhone(initial?.driver_phone ?? '');
    setOdometerKm(initial?.odometer_km ?? '');
    setNote(initial?.note ?? '');
  }, [initial, isMechanic, visible]);

  const lookupQuery = useVehicleLookup(visible && vehicleNumber.trim().length >= 3 ? vehicleNumber.trim() : '');
  const suggestions = lookupQuery.data ?? [];

  const applySuggestion = (s: VehicleSuggestion) => {
    setVehicleNumber(s.vehicle_number);
    if (s.vehicle_type) setVehicleType(s.vehicle_type);
    if (s.driver_name) setDriverName(s.driver_name);
    if (s.driver_phone) setDriverPhone(s.driver_phone);
    if (s.last_odometer_km) setOdometerKm(s.last_odometer_km);
  };

  const handleApply = () => {
    const cleanNo = vehicleNumber.trim().toUpperCase().replace(/\s+/g, ' ');
    const cleanName = driverName.trim();
    const cleanPhone = driverPhone.trim();
    const cleanKm = odometerKm.trim();
    const cleanNote = note.trim();
    if (!cleanNo && !cleanName && !cleanPhone && !cleanNote) {
      onSave(null);
      onClose();
      return;
    }
    onSave({
      vehicle_type: vehicleType,
      vehicle_number: cleanNo || null,
      driver_name: cleanName || null,
      driver_phone: cleanPhone || null,
      odometer_km: cleanKm || null,
      note: cleanNote || null,
    });
    onClose();
  };

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text size="s2" className="font-bold text-foreground">
              Vehicle & Driver Details
            </Text>
            <Text size="c1" variant="muted">
              Gaadi / Bus No. aur driver details bill pe add karein
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={20} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-3">
        {/* 1-Tap Vehicle Type Chips */}
        <View className="flex-row flex-wrap gap-2">
          {VEHICLE_TYPES.map((vt) => {
            const active = vehicleType === vt.key;
            return (
              <Pressable
                key={vt.key}
                onPress={() => setVehicleType(vt.key)}
                className={cn(
                  'flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-80',
                  active ? 'border-secondary bg-secondary' : 'border-border bg-background'
                )}>
                <Ionicons
                  name={vt.icon}
                  size={15}
                  color={active ? colors.highlight : colors.primary}
                />
                <Text
                  size="c1"
                  className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                  {vt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View>
          <Text size="c1" variant="muted" className="mb-1 font-semibold">
            Vehicle / Bus Number
          </Text>
          <Input
            value={vehicleNumber}
            onChangeText={(txt) => setVehicleNumber(txt.toUpperCase())}
            autoCapitalize="characters"
            placeholder="e.g. RJ14 PA 4421"
            leftIcon="bus-outline"
          />
          {suggestions.length > 0 && (
            <View className="mt-2 gap-1.5">
              {suggestions.slice(0, 3).map((s) => (
                <Pressable
                  key={s.vehicle_number}
                  onPress={() => applySuggestion(s)}
                  className="flex-row items-center justify-between rounded-xl border border-primary/25 bg-emerald-soft px-3 py-2 active:opacity-75">
                  <Text size="c1" className="font-bold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
                    {s.vehicle_number}
                  </Text>
                  <Text size="c1" variant="muted" numberOfLines={1}>
                    {s.driver_name || 'Tap to fill'} {s.driver_phone ? `• ${s.driver_phone}` : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Text size="c1" variant="muted" className="mb-1 font-semibold">
              Driver / Owner Name
            </Text>
            <Input
              value={driverName}
              onChangeText={setDriverName}
              placeholder="e.g. Ramesh"
              leftIcon="person-outline"
            />
          </View>
          <View className="flex-1">
            <Text size="c1" variant="muted" className="mb-1 font-semibold">
              Mobile Number
            </Text>
            <Input
              value={driverPhone}
              onChangeText={setDriverPhone}
              keyboardType="phone-pad"
              maxLength={14}
              placeholder="98765 43210"
              leftIcon="call-outline"
            />
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Text size="c1" variant="muted" className="mb-1 font-semibold">
              Meter (km) Optional
            </Text>
            <Input
              value={odometerKm}
              onChangeText={setOdometerKm}
              keyboardType="number-pad"
              placeholder="e.g. 42500"
              leftIcon="speedometer-outline"
            />
          </View>
          <View className="flex-1">
            <Text size="c1" variant="muted" className="mb-1 font-semibold">
              {isMechanic ? 'Kaam / Note' : 'Remark (Opt.)'}
            </Text>
            <Input
              value={note}
              onChangeText={setNote}
              placeholder={isMechanic ? 'Oil change' : 'Bus route / ref'}
              leftIcon="create-outline"
            />
          </View>
        </View>

        <View className="mt-1 flex-row gap-2.5">
          {initial ? (
            <Button
              variant="outline"
              label="Clear"
              className="flex-1"
              onPress={() => {
                onSave(null);
                onClose();
              }}
            />
          ) : null}
          <Button
            variant="secondary"
            label="Save Details"
            className="flex-1"
            onPress={handleApply}
          />
        </View>
      </View>
    </KeyboardSheet>
  );
};
