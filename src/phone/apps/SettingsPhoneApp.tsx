import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  loadSettings,
  saveSettings,
  type AppSettings,
} from '../../settings/storage';
import { savePhoneSettings, type PhoneSettings } from '../storage';
import { PhoneAppHeader } from '../PhoneChrome';
import { useI18n } from '../../i18n/I18nContext';

type Props = {
  onBack: () => void;
  phone: PhoneSettings;
  onPhoneChange: (next: PhoneSettings) => void;
};

export function SettingsPhoneApp({ onBack, phone, onPhoneChange }: Props) {
  const { t } = useI18n();
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    void loadSettings().then(setAppSettings);
  }, []);

  const patchPhone = (partial: Partial<PhoneSettings>) => {
    const next = { ...phone, ...partial };
    onPhoneChange(next);
    void savePhoneSettings(next);
  };

  const patchSound = (soundEnabled: boolean) => {
    if (!appSettings) return;
    const next = { ...appSettings, soundEnabled };
    setAppSettings(next);
    void saveSettings(next);
  };

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader title={t('app.settings')} onBack={onBack} tint="#2a2a2e" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>{t('phone.network')}</Text>
        <View style={styles.card}>
          <Row
            label="Wi-Fi"
            right={
              <Switch
                value={phone.wifi}
                onValueChange={(v) => patchPhone({ wifi: v })}
                trackColor={{ false: '#3a3a40', true: '#5ce1ff' }}
                thumbColor="#fff"
              />
            }
          />
          <View style={styles.divider} />
          <Row
            label={t('phone.mobileData')}
            right={
              <Switch
                value={phone.cellular}
                onValueChange={(v) => patchPhone({ cellular: v })}
                trackColor={{ false: '#3a3a40', true: '#5ce1ff' }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        <Text style={styles.section}>{t('phone.screen')}</Text>
        <View style={styles.card}>
          <Text style={styles.brightCaption}>{t('phone.brightness')}</Text>
          <View style={styles.brightRow}>
            <Ionicons name="sunny-outline" size={16} color="#8e8e93" />
            <View
              style={styles.track}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(e) => {
                e.currentTarget.measure((_x, _y, width) => {
                  const loc = e.nativeEvent.locationX;
                  const v = Math.min(1, Math.max(0.22, loc / Math.max(width, 1)));
                  patchPhone({ brightness: v });
                });
              }}
              onResponderMove={(e) => {
                e.currentTarget.measure((_x, _y, width) => {
                  const loc = e.nativeEvent.locationX;
                  const v = Math.min(1, Math.max(0.22, loc / Math.max(width, 1)));
                  patchPhone({ brightness: v });
                });
              }}
            >
              <View
                style={[styles.fill, { width: `${phone.brightness * 100}%` }]}
              />
            </View>
          </View>
        </View>

        <Text style={styles.section}>{t('phone.sound')}</Text>
        <View style={styles.card}>
          <Row
            label={t('phone.deviceSounds')}
            right={
              <Switch
                value={appSettings?.soundEnabled ?? true}
                onValueChange={patchSound}
                trackColor={{ false: '#3a3a40', true: '#5ce1ff' }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        <Text style={styles.section}>{t('settings.about')}</Text>
        <View style={styles.card}>
          <Row label={t('phone.device')} right={<Text style={styles.meta}>Darksoot Phone</Text>} />
          <View style={styles.divider} />
          <Row label={t('phone.system')} right={<Text style={styles.meta}>Darksoot 1.0</Text>} />
          <View style={styles.divider} />
          <Row label={t('phone.model')} right={<Text style={styles.meta}>Mini</Text>} />
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ label, right }: { label: string; right: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#111113' },
  content: { padding: 14, paddingBottom: 28 },
  section: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 6,
    marginTop: 6,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowLabel: { color: '#fff', fontSize: 15, flex: 1 },
  brightCaption: {
    color: '#fff',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#2a2a2e',
    marginLeft: 14,
  },
  brightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2a2a30',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#5ce1ff',
    borderRadius: 4,
  },
  meta: { color: '#8e8e93', fontSize: 13 },
});
