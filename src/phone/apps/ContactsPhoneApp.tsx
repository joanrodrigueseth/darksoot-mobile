import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchContacts, type Contact } from '../../api/client';
import {
  avatarGradient,
  contactPhone,
  initialsFromName,
  playerPhone,
} from '../../characters/assets';
import { CharacterAvatar } from '../../components/CharacterAvatar';
import { loadProfile, type UserProfile } from '../../profile/storage';
import { PhoneAppHeader } from '../PhoneChrome';
import { useI18n } from '../../i18n/I18nContext';
import { translateStatus } from '../../i18n/translate';

type Props = {
  onBack: () => void;
  onCall: (name: string, number: string) => void;
};

export function ContactsPhoneApp({ onBack, onCall }: Props) {
  const { t } = useI18n();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [me, setMe] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Contact | 'me' | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    void Promise.all([fetchContacts(), loadProfile()])
      .then(([data, profile]) => {
        if (!alive) return;
        setContacts(data.contacts);
        setMe(profile);
      })
      .catch(() => {
        if (alive) setContacts([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q),
    );
  }, [contacts, query]);

  if (open && open !== 'me') {
    const phone = contactPhone(open.id, open.phone) || '—';
    return (
      <ContactCard
        name={open.name}
        subtitle={
          open.unlocked
            ? translateStatus(open.status) || t('chat.available')
            : t('profile.blocked')
        }
        phone={phone}
        initials={initialsFromName(open.name)}
        colors={avatarGradient(open.avatarKey)}
        avatarKey={open.avatarKey}
        locked={!open.unlocked}
        onBack={() => setOpen(null)}
        onCall={() => onCall(open.name, phone)}
      />
    );
  }

  if (open === 'me' && me) {
    const phone = playerPhone(me.phone);
    return (
      <ContactCard
        name={me.displayName}
        subtitle={t('common.you')}
        phone={phone}
        initials={initialsFromName(me.displayName)}
        colors={['#3a2020', '#5a3030']}
        avatarUri={me.avatarUri}
        locked={false}
        onBack={() => setOpen(null)}
        onCall={() => onCall(me.displayName, phone)}
      />
    );
  }

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader title={t('app.contacts')} onBack={onBack} tint="#141416" large />
      <View style={styles.search}>
        <Ionicons name="search" size={16} color="#8e8e93" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('search')}
          placeholderTextColor="#6d6d72"
          style={styles.searchInput}
        />
      </View>
      {loading ? (
        <ActivityIndicator color="#e53935" style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {me ? (
            <Pressable
              onPress={() => setOpen('me')}
              style={({ pressed }) => [styles.meCard, pressed && styles.pressed]}
            >
              {me.avatarUri ? (
                <Image source={{ uri: me.avatarUri }} style={styles.meAvatar} />
              ) : (
                <View style={[styles.meAvatar, { backgroundColor: '#3a2020' }]}>
                  <Text style={styles.avatarText}>
                    {initialsFromName(me.displayName)}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.meName}>{me.displayName}</Text>
                <Text style={styles.meSub}>{playerPhone(me.phone)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#8e8e93" />
            </Pressable>
          ) : null}

          <Text style={styles.section}>A–Z</Text>
          {filtered.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setOpen(c)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <CharacterAvatar
                avatarKey={c.avatarKey}
                name={c.name}
                size={44}
              />
              <View style={styles.meta}>
                <Text style={styles.name}>{c.name}</Text>
                <Text style={styles.sub}>
                  {contactPhone(c.id, c.phone) || '—'}
                </Text>
              </View>
              {!c.unlocked ? (
                <Ionicons name="lock-closed" size={14} color="#8e8e93" />
              ) : (
                <Ionicons name="chevron-forward" size={16} color="#3a3a40" />
              )}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function ContactCard({
  name,
  subtitle,
  phone,
  initials,
  colors,
  avatarUri,
  avatarKey,
  locked,
  onBack,
  onCall,
}: {
  name: string;
  subtitle: string;
  phone: string;
  initials: string;
  colors: [string, string];
  avatarUri?: string | null;
  avatarKey?: string;
  locked: boolean;
  onBack: () => void;
  onCall: () => void;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.wrap}>
      <PhoneAppHeader title="" onBack={onBack} tint="#141416" />
      <ScrollView contentContainerStyle={styles.detail}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.bigAvatar} />
        ) : avatarKey ? (
          <CharacterAvatar
            avatarKey={avatarKey}
            name={name}
            size={104}
          />
        ) : (
          <LinearGradient colors={colors} style={styles.bigAvatar}>
            <Text style={styles.initials}>{initials}</Text>
          </LinearGradient>
        )}
        <Text style={styles.detailName}>{name}</Text>
        <Text style={styles.detailMeta}>{subtitle}</Text>

        <View style={styles.detailActions}>
          <Action
            icon="chatbubble"
            label={t('contacts.msg')}
            color="#5ac8fa"
            disabled={locked}
            onPress={() => {}}
          />
          <Action
            icon="call"
            label={t('chat.call')}
            color="#34c759"
            disabled={locked}
            onPress={onCall}
          />
          <Action
            icon="videocam"
            label={t('contacts.video')}
            color="#5ac8fa"
            disabled={locked}
            onPress={() => {}}
          />
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>celular</Text>
          <Text style={styles.infoValue}>{phone}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Action({
  icon,
  label,
  color,
  disabled,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.action, disabled && styles.disabled]}
    >
      <View style={[styles.actionIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={18} color="#fff" />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#141416' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#1c1c1e',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 36,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 15, padding: 0 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 20 },
  meCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#1c1c1e',
    borderRadius: 14,
    padding: 12,
  },
  meAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meName: { color: '#fff', fontSize: 17, fontWeight: '700' },
  meSub: { color: '#8e8e93', fontSize: 12, marginTop: 2 },
  section: {
    color: '#8e8e93',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginLeft: 18,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#222',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  meta: { flex: 1 },
  name: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sub: { color: '#8e8e93', fontSize: 12, marginTop: 2 },
  detail: { alignItems: 'center', paddingBottom: 28 },
  bigAvatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#fff', fontSize: 34, fontWeight: '700' },
  detailName: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 12 },
  detailMeta: { color: '#8e8e93', fontSize: 14, marginTop: 4 },
  detailActions: { flexDirection: 'row', gap: 22, marginTop: 22 },
  action: { alignItems: 'center', gap: 6 },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { color: '#8e8e93', fontSize: 11, fontWeight: '600' },
  infoCard: {
    alignSelf: 'stretch',
    marginTop: 24,
    marginHorizontal: 16,
    backgroundColor: '#1c1c1e',
    borderRadius: 14,
    padding: 14,
  },
  infoLabel: { color: '#8e8e93', fontSize: 12, marginBottom: 4 },
  infoValue: { color: '#5ac8fa', fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.75 },
});
