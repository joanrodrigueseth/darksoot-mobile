import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import type { WebView as WebViewType } from 'react-native-webview';
import { notifyWarning } from '../notify/AppNotify';
import { useAppTheme } from '../theme/ThemeContext';
import { CURATED_PAGES, resolveBrowserTarget } from '../apps/browserPages';
import { WOLF_ICON } from '../phone/catalog';
import { useI18n } from '../i18n/I18nContext';

type Props = {
  topInset: number;
  onBack: () => void;
};

export function WolfBrowserApp({ topInset, onBack }: Props) {
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const webRef = useRef<WebViewType>(null);
  const [address, setAddress] = useState('findruby.local');
  const [currentUrl, setCurrentUrl] = useState('');
  const [uri, setUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [showHome, setShowHome] = useState(true);

  const chromeBg = scheme === 'light' ? colors.surface : '#0e1118';
  const barBg = scheme === 'light' ? '#eef1f6' : '#161b24';

  const navigateTo = useCallback(
    (raw: string) => {
      const target = resolveBrowserTarget(raw);
      if (target.blocked || !target.uri) {
        notifyWarning(t('app.browser'), target.reason ?? t('browser.blocked'));
        return;
      }
      setAddress(target.displayUrl);
      setCurrentUrl(target.displayUrl);
      setUri(target.uri);
      setShowHome(false);
      setLoading(true);
    },
    [],
  );

  const onSubmit = () => navigateTo(address);

  const homeBookmarks = useMemo(() => CURATED_PAGES, []);

  return (
    <KeyboardAvoidingView
      style={[styles.wrap, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.topBar,
          {
            paddingTop: topInset + 6,
            backgroundColor: chromeBg,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={onBack} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Image source={WOLF_ICON} style={styles.brandIcon} />
        <Text style={[styles.brand, { color: colors.text }]} numberOfLines={1}>
          Internet
        </Text>
        <Pressable
          onPress={() => {
            setShowHome(true);
            setUri(null);
            setAddress('');
            setCurrentUrl('');
          }}
          hitSlop={10}
          style={styles.iconBtn}
        >
          <Ionicons name="home-outline" size={20} color={colors.textMuted} />
        </Pressable>
      </View>

      <View
        style={[
          styles.navRow,
          { backgroundColor: chromeBg, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => webRef.current?.goBack()}
          disabled={!canGoBack || showHome}
          style={styles.navBtn}
        >
          <Ionicons
            name="arrow-back"
            size={18}
            color={canGoBack && !showHome ? colors.text : colors.border}
          />
        </Pressable>
        <Pressable
          onPress={() => webRef.current?.goForward()}
          disabled={!canGoForward || showHome}
          style={styles.navBtn}
        >
          <Ionicons
            name="arrow-forward"
            size={18}
            color={canGoForward && !showHome ? colors.text : colors.border}
          />
        </Pressable>
        <Pressable
          onPress={() => webRef.current?.reload()}
          disabled={showHome || !uri}
          style={styles.navBtn}
        >
          <Ionicons
            name="refresh"
            size={18}
            color={!showHome && uri ? colors.text : colors.border}
          />
        </Pressable>

        <View style={[styles.addressWrap, { backgroundColor: barBg }]}>
          <Ionicons name="lock-closed" size={12} color={colors.cyan} />
          <TextInput
            style={[styles.addressInput, { color: colors.text }]}
            value={address}
            onChangeText={setAddress}
            onSubmitEditing={onSubmit}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            placeholder={t('browser.urlPlaceholder')}
            placeholderTextColor={colors.textMuted}
            selectTextOnFocus
          />
          {loading ? (
            <ActivityIndicator size="small" color={colors.cyan} />
          ) : (
            <Pressable onPress={onSubmit} hitSlop={8}>
              <Ionicons name="arrow-forward-circle" size={20} color={colors.cyan} />
            </Pressable>
          )}
        </View>
      </View>

      {showHome || !uri ? (
        <ScrollView
          contentContainerStyle={styles.home}
          keyboardShouldPersistTaps="handled"
        >
          <Image source={WOLF_ICON} style={styles.homeLogo} />
          <Text style={[styles.homeTitle, { color: colors.text }]}>
            {t('app.browser')}
          </Text>
          <Text style={[styles.homeSub, { color: colors.textMuted }]}>
            {t('browser.hint')}
          </Text>

          <Text style={[styles.section, { color: colors.textMuted }]}>
            {t('browser.pages')}
          </Text>
          {homeBookmarks.map((page) => (
            <Pressable
              key={page.host}
              onPress={() => navigateTo(page.host)}
              style={({ pressed }) => [
                styles.bookmark,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.bookmarkIcon}>
                <Ionicons name="globe-outline" size={18} color={colors.cyan} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bookmarkTitle, { color: colors.text }]}>
                  {page.title}
                </Text>
                <Text
                  style={[styles.bookmarkHint, { color: colors.textMuted }]}
                >
                  {page.host === 'findruby.local'
                    ? t('browser.forumHint')
                    : page.host === 'soot.local'
                      ? t('browser.mirrorHint')
                      : page.host === 'example.com'
                        ? t('browser.testHint')
                        : t('browser.searchHint')}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.webWrap}>
          <WebView
            ref={webRef}
            source={{ uri }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onNavigationStateChange={(nav) => {
              setCanGoBack(nav.canGoBack);
              setCanGoForward(nav.canGoForward);
              if (nav.url && !nav.url.startsWith('data:')) {
                setCurrentUrl(nav.url);
                setAddress(nav.url);
              }
            }}
            onError={() => {
              setLoading(false);
              notifyWarning(
                t('browser.loadFailTitle'),
                t('browser.loadFail'),
              );
            }}
            startInLoadingState
            allowsBackForwardNavigationGestures
            setSupportMultipleWindows={false}
            style={{ flex: 1, backgroundColor: colors.bg }}
          />
          {currentUrl ? (
            <Text
              style={[styles.statusUrl, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {currentUrl}
            </Text>
          ) : null}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  brandIcon: { width: 28, height: 28, borderRadius: 7 },
  brand: { flex: 1, fontWeight: '700', fontSize: 16 },
  iconBtn: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  addressInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  home: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
    alignItems: 'center',
  },
  homeLogo: {
    width: 88,
    height: 88,
    borderRadius: 20,
    marginBottom: 14,
  },
  homeTitle: { fontSize: 24, fontWeight: '800' },
  homeSub: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  section: {
    alignSelf: 'stretch',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  bookmark: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  bookmarkIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(92,225,255,0.12)',
  },
  bookmarkTitle: { fontSize: 15, fontWeight: '700' },
  bookmarkHint: { fontSize: 12, marginTop: 2 },
  pressed: { opacity: 0.8 },
  webWrap: { flex: 1 },
  statusUrl: {
    fontSize: 11,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
