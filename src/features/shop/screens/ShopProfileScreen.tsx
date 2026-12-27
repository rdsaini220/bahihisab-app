import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { VERTICAL_LIST } from '@/core/config/verticalConfig';
import {
  inventoryModeToFlags,
  resolveInventoryMode,
  type InventoryMode,
} from '@/core/hooks/useInventoryMode';
import { useInventoryAlerts } from '@/features/inventory/api/useInventoryApi';
import { InventoryModePicker } from '@/features/shop/components/InventoryModePicker';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopSession } from '@/core/providers/ShopProvider';
import { useShopStore } from '@/core/store/shop.store';
import { useMyShop, useUpdateShop, useUpdateShopModules } from '@/features/shop/api/useShopApi';
import { DeleteShopSheet } from '@/features/shop/components/DeleteShopSheet';
import { ShopLogoAvatar } from '@/features/shop/components/ShopLogoAvatar';
import { pickShopLogo } from '@/features/shop/utils/pickShopLogo';
import type { BusinessType } from '@/types/pos';
import { cn } from '@/utils/cn';
import { isValidUpiId } from '@/utils/upi';
import { isValidEmail } from '@/utils/validation';

const VERTICALS: Array<{ key: BusinessType; label: string }> = VERTICAL_LIST.map((v) => ({
  key: v.key,
  label: v.shortLabel,
}));

const MODULE_OPTIONS = [
  { key: 'expiry_tracking', label: 'Batch & Expiry Tracking', subtitle: 'Track expiring stock & FEFO' },
  { key: 'loose_items', label: 'Loose / Weight Items', subtitle: 'Sell by kg, g, litre or meter' },
  { key: 'gst_billing', label: 'GST Tax Slabs', subtitle: 'Show CGST/SGST breakdown' },
  { key: 'smart_qr', label: 'Smart Invoice QR v1.0', subtitle: 'Embed scannable bill JSON QR' },
];

interface ShopProfileScreenProps {
  onSaved: () => void;
}

export const ShopProfileScreen: React.FC<ShopProfileScreenProps> = ({ onSaved }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const activeShopRole = useShopStore((s) => s.activeShopRole);
  const updateShopStore = useShopStore((s) => s.updateShop);
  const {
    uploadShopLogo,
    removeShopLogo,
    deleteActiveShop,
    openCreateShop,
    isBusinessTypeLocked,
  } = useShopSession();

  const shopQuery = useMyShop(Boolean(activeShop?.id));
  const updateShop = useUpdateShop();
  const updateModules = useUpdateShopModules();

  const liveShop = shopQuery.data ?? activeShop;
  const isOwner = activeShopRole === 'owner';
  const locked = Boolean(liveShop?.is_business_type_locked ?? isBusinessTypeLocked);

  const [name, setName] = useState(liveShop?.name ?? '');
  const [businessType, setBusinessType] = useState<BusinessType>(
    (liveShop?.business_type as BusinessType) ?? 'general'
  );
  const [gstin, setGstin] = useState(liveShop?.gstin ?? '');
  const [upiId, setUpiId] = useState(liveShop?.upi_id ?? '');
  const [phone, setPhone] = useState(liveShop?.phone ?? '');
  const [email, setEmail] = useState(liveShop?.email ?? '');
  const [address, setAddress] = useState(liveShop?.address ?? '');
  const [invoicePrefix, setInvoicePrefix] = useState(liveShop?.invoice_prefix ?? 'INV');
  const [modules, setModules] = useState<Record<string, boolean>>(() => ({
    expiry_tracking: true,
    loose_items: true,
    gst_billing: true,
    smart_qr: true,
    track_inventory: true,
    allow_negative_stock: true,
    ...(liveShop?.modules_config_json ?? {}),
  }));
  const currentInventoryMode = resolveInventoryMode(modules).mode;
  const alertsForMode = useInventoryAlerts(
    isOwner && currentInventoryMode === 'strict' && liveShop?.modules_config_json?.track_inventory !== false
  );
  const negativeCount =
    alertsForMode.data?.negative_count ??
    (alertsForMode.data?.out_of_stock ?? []).filter((p) => Number(p.stock_qty) < 0).length;

  const handleInventoryModeChange = (nextMode: InventoryMode) => {
    const flags = inventoryModeToFlags(nextMode);
    setModules((prev) => ({
      ...prev,
      track_inventory: flags.track_inventory,
      allow_negative_stock: flags.allow_negative_stock,
    }));
  };
  const [isLogoBusy, setIsLogoBusy] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const syncedShopStampRef = useRef<string | null>(null);

  useEffect(() => {
    if (!shopQuery.data) return;
    const s = shopQuery.data;
    updateShopStore(s);
    const stamp = `${s.id}:${s.version_number ?? 1}`;
    if (syncedShopStampRef.current === stamp) return;
    syncedShopStampRef.current = stamp;
    setName(s.name ?? '');
    setBusinessType((s.business_type as BusinessType) ?? 'general');
    setGstin(s.gstin ?? '');
    setUpiId(s.upi_id ?? '');
    setPhone(s.phone ?? '');
    setEmail(s.email ?? '');
    setAddress(s.address ?? '');
    setInvoicePrefix(s.invoice_prefix ?? 'INV');
    setModules((prev) => ({ ...prev, ...(s.modules_config_json ?? {}) }));
  }, [shopQuery.data, updateShopStore]);

  const isSaving = updateShop.isPending || updateModules.isPending;

  const handleUploadLogo = async (source: 'gallery' | 'camera') => {
    const asset = await pickShopLogo(source);
    if (!asset) return;
    setIsLogoBusy(true);
    try {
      await uploadShopLogo(asset);
    } catch {
      toast.error('Could not upload shop logo. Try PNG/JPG under 2 MB.');
    } finally {
      setIsLogoBusy(false);
    }
  };

  const handleRemoveLogo = async () => {
    setIsLogoBusy(true);
    try {
      await removeShopLogo();
    } finally {
      setIsLogoBusy(false);
    }
  };

  const handleSelectVertical = (key: BusinessType) => {
    if (locked && key !== businessType) {
      toast.warning('Data exists — create a new shop or delete this shop to change category.');
      return;
    }
    setBusinessType(key);
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      toast.error('Please enter a valid shop name.');
      return;
    }
    const cleanUpi = upiId.trim();
    if (cleanUpi && !isValidUpiId(cleanUpi)) {
      toast.error('Please enter a valid UPI ID (e.g. shopname@okaxis).');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        name: cleanName,
        gstin: gstin.trim().toUpperCase() || null,
        upi_id: cleanUpi || null,
        phone: phone.trim() || null,
        email: cleanEmail || null,
        address: address.trim() || null,
        invoice_prefix: invoicePrefix.trim().toUpperCase() || 'INV',
      };
      if (!locked) {
        payload.business_type = businessType;
      }
      const updated = await updateShop.mutateAsync(payload);
      await updateModules.mutateAsync({ enabled_modules: modules });
      updateShopStore({
        ...updated,
        modules_config_json: { ...updated.modules_config_json, ...modules },
      });
      onSaved();
    } catch {
      // Errors toasted by useAppMutation
    }
  };

  const handleConfirmDelete = async (confirmName: string) => {
    setIsDeleting(true);
    try {
      const ok = await deleteActiveShop(confirmName);
      if (ok) setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ScreenContainer>
      <Header title="Shop Profile & UPI" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-4">
          {/* Per-Shop Logo Card */}
          <View className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-4">
            <ShopLogoAvatar
              name={name || liveShop?.name}
              logoUrl={liveShop?.logo_url}
              size={68}
              showCameraBadge
            />
            <View className="min-w-0 flex-1 gap-2">
              <View>
                <Text size="p2" className="font-bold text-foreground">
                  Shop Logo
                </Text>
                <Text size="c1" variant="muted">
                  Shown on bills, PDFs & shop switcher (max 2 MB)
                </Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  disabled={isLogoBusy}
                  onPress={() => void handleUploadLogo('gallery')}
                  className="min-h-8 items-center justify-center rounded-full bg-secondary px-3 active:opacity-80">
                  <Text size="c1" className="font-bold text-white">
                    {isLogoBusy ? 'Uploading...' : liveShop?.logo_url ? 'Change Logo' : 'Upload Logo'}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={isLogoBusy}
                  onPress={() => void handleUploadLogo('camera')}
                  className="min-h-8 items-center justify-center rounded-full border border-border bg-background px-3 active:opacity-80">
                  <Text size="c1" className="font-semibold text-foreground">
                    Camera
                  </Text>
                </Pressable>
                {liveShop?.logo_url ? (
                  <Pressable
                    disabled={isLogoBusy}
                    onPress={() => void handleRemoveLogo()}
                    className="min-h-8 items-center justify-center rounded-full bg-error-soft px-3 active:opacity-80">
                    <Text size="c1" variant="error" className="font-bold">
                      Remove
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          {/* Shop Identity */}
          <View className="gap-3.5 rounded-2xl border border-border bg-card p-4">
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Name *
              </Text>
              <Input value={name} onChangeText={setName} placeholder="Shop name" />
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text size="l1" className="font-semibold text-foreground">
                  Business Type
                </Text>
                {locked ? (
                  <View className="flex-row items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5">
                    <Ionicons name="lock-closed" size={11} color={colors.warningDark} />
                    <Text size="c1" className="font-bold text-warning-dark">
                      Locked
                    </Text>
                  </View>
                ) : null}
              </View>
              <View className="flex-row flex-wrap gap-2">
                {VERTICALS.map((v) => {
                  const active = businessType === v.key;
                  const disabled = locked && !active;
                  return (
                    <Pressable
                      key={v.key}
                      onPress={() => handleSelectVertical(v.key)}
                      className={cn(
                        'min-h-10 items-center justify-center rounded-full border px-3.5 active:opacity-75',
                        active
                          ? 'border-secondary bg-secondary'
                          : disabled
                            ? 'border-border/50 bg-muted opacity-45'
                            : 'border-border bg-background'
                      )}>
                      <Text
                        size="c1"
                        className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                        {v.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {locked ? (
                <View className="gap-2 rounded-xl border border-warning/30 bg-warning-soft p-3">
                  <Text size="c1" className="text-foreground">
                    Is dukaan mein data save hai, isliye category change nahi ho sakti. Nayi category ke liye alag shop banayein.
                  </Text>
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={openCreateShop}
                      className="rounded-full bg-secondary px-3 py-1.5 active:opacity-80">
                      <Text size="c1" className="font-bold text-white">
                        + Create New Shop
                      </Text>
                    </Pressable>
                    {isOwner ? (
                      <Pressable
                        onPress={() => setIsDeleteOpen(true)}
                        className="rounded-full border border-error/40 bg-card px-3 py-1.5 active:opacity-80">
                        <Text size="c1" variant="error" className="font-bold">
                          Delete Shop
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                UPI ID (Dynamic Payment QR)
              </Text>
              <Input
                value={upiId}
                onChangeText={setUpiId}
                autoCapitalize="none"
                placeholder="shopname@okaxis"
              />
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 gap-1.5">
                <Text size="l1" className="font-semibold text-foreground">
                  GSTIN
                </Text>
                <Input
                  value={gstin}
                  onChangeText={(v) => setGstin(v.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={15}
                  placeholder="Optional"
                />
              </View>
              <View className="w-28 gap-1.5">
                <Text size="l1" className="font-semibold text-foreground">
                  Bill Prefix
                </Text>
                <Input
                  value={invoicePrefix}
                  onChangeText={(v) => setInvoicePrefix(v.toUpperCase().slice(0, 10))}
                  autoCapitalize="characters"
                  placeholder="INV"
                />
              </View>
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Phone
              </Text>
              <Input
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Email (Optional)
              </Text>
              <Input
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="shop@example.com"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Address (Optional)
              </Text>
              <Input
                value={address}
                onChangeText={setAddress}
                placeholder="Shop address printed on bills"
                multiline
              />
            </View>
          </View>

          {/* Inventory & Billing Mode (Owner only) */}
          {isOwner ? (
            <View className="gap-2.5">
              <View className="flex-row items-center gap-2 px-1">
                <Ionicons name="cube-outline" size={18} color={colors.primary} />
                <Text size="p2" className="font-bold text-foreground">
                  {t('inventoryMode.sectionTitle')}
                </Text>
              </View>
              <InventoryModePicker
                value={currentInventoryMode}
                onChange={handleInventoryModeChange}
                negativeCount={negativeCount}
              />
            </View>
          ) : null}

          {/* Feature Modules */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            <View className="flex-row items-center gap-2 border-b border-border/60 px-4 py-3">
              <Ionicons name="options-outline" size={18} color={colors.primary} />
              <Text size="p2" className="font-bold text-foreground">
                Active Shop Modules
              </Text>
            </View>
            {MODULE_OPTIONS.map((mod, idx) => (
              <View
                key={mod.key}
                className={`flex-row items-center justify-between px-4 py-3 ${
                  idx > 0 ? 'border-t border-border/50' : ''
                }`}>
                <View className="flex-1 pr-3">
                  <Text size="p2" className="font-semibold text-foreground">
                    {mod.label}
                  </Text>
                  <Text size="c1" variant="muted">
                    {mod.subtitle}
                  </Text>
                </View>
                <Switch
                  value={Boolean(modules[mod.key])}
                  onValueChange={(val) =>
                    setModules((prev) => ({ ...prev, [mod.key]: val }))
                  }
                  trackColor={{ false: colors.muted, true: colors.primary }}
                />
              </View>
            ))}
          </View>

          {/* Owner-Only Danger Zone: Delete Shop Only (Never Deletes User Account) */}
          {isOwner ? (
            <View className="gap-3 rounded-2xl border border-error/30 bg-error-soft p-4">
              <View className="flex-row items-center gap-2">
                <Ionicons name="trash-outline" size={18} color={colors.error} />
                <Text size="p2" variant="error" className="font-bold">
                  Danger Zone — Delete This Shop
                </Text>
              </View>
              <Text size="c1" variant="muted">
                Deletes only &ldquo;{liveShop?.name}&rdquo; and its records. Your BahiHisab account and other shops remain completely safe.
              </Text>
              <Button
                variant="danger"
                label="Delete Shop Only"
                onPress={() => setIsDeleteOpen(true)}
              />
            </View>
          ) : null}
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="highlight"
          label={isSaving ? 'Saving...' : 'Save Shop Settings'}
          loading={isSaving}
          disabled={isSaving}
          onPress={() => void handleSave()}
        />
      </ScreenFooter>

      <DeleteShopSheet
        visible={isDeleteOpen}
        shop={liveShop}
        isDeleting={isDeleting}
        onClose={() => setIsDeleteOpen(false)}
        onConfirmDelete={handleConfirmDelete}
      />
    </ScreenContainer>
  );
};
