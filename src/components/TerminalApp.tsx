import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { loadProfile } from '../profile/storage';
import { playTerminal } from '../audio/sounds';

type Props = {
  topInset: number;
  onBack: () => void;
};

type Line = {
  id: number;
  text: string;
  tone?: 'out' | 'err' | 'dim' | 'accent';
};

const MONO = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
const HOST = 'darksoot';

/** Unix-style login from display name: lowercase, spaces → `-`. */
export function toUnixUsername(displayName: string): string {
  const slug = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
  return slug || 'user';
}

function buildFs(home: string, user: string): Record<string, 'dir' | string> {
  return {
    [home]: 'dir',
    [`${home}/Documents`]: 'dir',
    [`${home}/Downloads`]: 'dir',
    [`${home}/.zshrc`]:
      `# darksoot zsh\nexport PATH="$HOME/bin:$PATH"\nalias ll="ls -la"\nprompt="%n@%m %~ %# "\n# user: ${user}\n`,
    [`${home}/notes.txt`]:
      'Lembretes\n---------\n- Lowe mandou algo sobre Ruby\n- findruby.local\n- pendrive: ruby_pendrive.enc\n',
    [`${home}/Documents/dossier.txt`]:
      'CLASSIFICADO\nObjetivo: localizar Ruby\nPistas: carvão, fumaça, fórum\n',
    [`${home}/Downloads/ruby_pendrive.enc`]:
      '-----BEGIN DARKSOOT CIPHER-----\nU2FsdGVkX1+8f3a9c0dE...\n[encrypted blob — use o minigame DECRYPT]\n-----END DARKSOOT CIPHER-----\n',
    [`${home}/Downloads/readme.md`]:
      '# Downloads\nArquivos recebidos.\nruby_pendrive.enc — criptografado\n',
  };
}

function normalizePath(home: string, cwd: string, target: string): string {
  let parts: string[];
  if (target.startsWith('/')) {
    parts = target.split('/').filter(Boolean);
  } else if (target === '~' || target.startsWith('~/')) {
    const rest = target === '~' ? '' : target.slice(2);
    parts = [
      ...home.split('/').filter(Boolean),
      ...rest.split('/').filter(Boolean),
    ];
  } else {
    parts = [
      ...cwd.split('/').filter(Boolean),
      ...target.split('/').filter(Boolean),
    ];
  }
  const stack: string[] = [];
  for (const p of parts) {
    if (p === '.' || p === '') continue;
    if (p === '..') stack.pop();
    else stack.push(p);
  }
  return `/${stack.join('/')}` || '/';
}

function pathExists(fs: Record<string, 'dir' | string>, path: string): boolean {
  if (fs[path] != null) return true;
  return Object.keys(fs).some((k) => k.startsWith(`${path}/`));
}

function isDir(fs: Record<string, 'dir' | string>, path: string): boolean {
  if (fs[path] === 'dir') return true;
  return Object.keys(fs).some((k) => k.startsWith(`${path}/`));
}

function listDir(
  fs: Record<string, 'dir' | string>,
  home: string,
  user: string,
  path: string,
  long: boolean,
): string[] {
  const prefix = path === '/' ? '/' : `${path}/`;
  const names = new Set<string>();
  for (const key of Object.keys(fs)) {
    if (!key.startsWith(prefix)) continue;
    const rest = key.slice(prefix.length);
    if (!rest) continue;
    const name = rest.split('/')[0];
    if (name) names.add(name);
  }
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  if (!long) {
    return sorted.map((n) => {
      const full = normalizePath(home, path, n);
      return isDir(fs, full) ? `${n}/` : n;
    });
  }
  return sorted.map((n) => {
    const full = normalizePath(home, path, n);
    const dir = isDir(fs, full);
    const mode = dir ? 'drwxr-xr-x' : '-rw-r--r--';
    const size = dir ? 4096 : String(fs[full] ?? '').length || 512;
    return `${mode}  1 ${user}  soot  ${String(size).padStart(5)}  ${n}${dir ? '/' : ''}`;
  });
}

function displayCwd(home: string, cwd: string): string {
  if (cwd === home) return '~';
  if (cwd.startsWith(`${home}/`)) return `~${cwd.slice(home.length)}`;
  return cwd;
}

function banner(): string[] {
  return [
    'Darksoot Terminal  zsh 5.9 (aarch64-darksoot)',
    `Last login: ${new Date().toUTCString()} on pts/0`,
    'Digite `help` para comandos.',
    '',
  ];
}

export function TerminalApp({ topInset, onBack }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const lineId = useRef(0);
  const [user, setUser] = useState<string | null>(null);
  const [cwd, setCwd] = useState('');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const home = user ? `/home/${user}` : '';
  const fs = useMemo(
    () => (user && home ? buildFs(home, user) : {}),
    [user, home],
  );

  useEffect(() => {
    let alive = true;
    void loadProfile().then((p) => {
      if (!alive) return;
      const name = toUnixUsername(p.displayName);
      const homePath = `/home/${name}`;
      setUser(name);
      setCwd(homePath);
      setLines(
        banner().map((text) => ({
          id: ++lineId.current,
          text,
          tone: text.startsWith('Digite') ? ('dim' as const) : ('out' as const),
        })),
      );
    });
    return () => {
      alive = false;
    };
  }, []);

  const prompt = useMemo(() => {
    if (!user || !home) return '';
    return `${user}@${HOST} ${displayCwd(home, cwd)} % `;
  }, [user, home, cwd]);

  const push = (chunks: { text: string; tone?: Line['tone'] }[]) => {
    setLines((prev) => [
      ...prev,
      ...chunks.map((c) => ({
        id: ++lineId.current,
        text: c.text,
        tone: c.tone ?? 'out',
      })),
    ]);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 40);
    return () => clearTimeout(t);
  }, [lines, input]);

  const run = (raw: string) => {
    if (!user || !home) return;
    void playTerminal();
    const cmdLine = raw.replace(/\s+$/, '');
    push([{ text: `${prompt}${cmdLine}`, tone: 'accent' }]);
    if (!cmdLine.trim()) return;

    setHistory((h) => [...h, cmdLine]);
    setHistIdx(null);

    const parts = cmdLine.trim().split(/\s+/);
    const cmd = parts[0] ?? '';
    const args = parts.slice(1);

    switch (cmd) {
      case 'help':
        push([
          { text: 'Comandos disponíveis:', tone: 'dim' },
          { text: '  help, clear, exit' },
          { text: '  pwd, ls [-la], cd [dir], cat <file>' },
          { text: '  echo, whoami, hostname, uname, date' },
          { text: '  history, neofetch' },
          { text: '  decrypt, ping <host>' },
        ]);
        break;
      case 'clear':
      case 'cls':
        setLines([]);
        break;
      case 'exit':
      case 'logout':
        onBack();
        break;
      case 'pwd':
        push([{ text: cwd }]);
        break;
      case 'whoami':
        push([{ text: user }]);
        break;
      case 'hostname':
        push([{ text: HOST }]);
        break;
      case 'date':
        push([{ text: new Date().toString() }]);
        break;
      case 'uname':
        push([
          {
            text:
              args[0] === '-a'
                ? 'Darksoot 5.9.0-soot #1 SMP PREEMPT aarch64 GNU/Linux'
                : 'Darksoot',
          },
        ]);
        break;
      case 'echo':
        push([{ text: args.join(' ') }]);
        break;
      case 'history':
        history.forEach((h, i) => {
          push([{ text: `  ${String(i + 1).padStart(4)}  ${h}`, tone: 'dim' }]);
        });
        push([
          {
            text: `  ${String(history.length + 1).padStart(4)}  ${cmdLine}`,
            tone: 'dim',
          },
        ]);
        break;
      case 'ls': {
        const long =
          args.includes('-l') || args.includes('-la') || args.includes('-al');
        const targetArg = args.find((a) => !a.startsWith('-')) ?? '.';
        const target = normalizePath(home, cwd, targetArg);
        if (!pathExists(fs, target)) {
          push([
            {
              text: `ls: ${targetArg}: No such file or directory`,
              tone: 'err',
            },
          ]);
          break;
        }
        if (!isDir(fs, target)) {
          push([{ text: targetArg }]);
          break;
        }
        const entries = listDir(fs, home, user, target, long);
        if (entries.length === 0) push([{ text: '', tone: 'dim' }]);
        else entries.forEach((e) => push([{ text: e }]));
        break;
      }
      case 'cd': {
        const targetArg = args[0] ?? '~';
        const target = normalizePath(home, cwd, targetArg);
        if (!pathExists(fs, target) || !isDir(fs, target)) {
          push([
            {
              text: `cd: no such file or directory: ${targetArg}`,
              tone: 'err',
            },
          ]);
          break;
        }
        setCwd(target);
        break;
      }
      case 'cat': {
        if (!args[0]) {
          push([{ text: 'cat: missing file operand', tone: 'err' }]);
          break;
        }
        const target = normalizePath(home, cwd, args[0]);
        const content = fs[target];
        if (content == null || content === 'dir') {
          push([
            {
              text: isDir(fs, target)
                ? `cat: ${args[0]}: Is a directory`
                : `cat: ${args[0]}: No such file or directory`,
              tone: 'err',
            },
          ]);
          break;
        }
        content.split('\n').forEach((line) => push([{ text: line }]));
        break;
      }
      case 'ping': {
        const host = args[0] ?? 'findruby.local';
        push([
          { text: `PING ${host} (10.0.66.13): 56 data bytes`, tone: 'dim' },
          { text: `64 bytes from ${host}: icmp_seq=0 ttl=54 time=42.1 ms` },
          { text: `64 bytes from ${host}: icmp_seq=1 ttl=54 time=39.8 ms` },
          { text: `--- ${host} ping statistics ---`, tone: 'dim' },
          {
            text: '2 packets transmitted, 2 packets received, 0.0% packet loss',
          },
        ]);
        break;
      }
      case 'decrypt':
      case 'openssl':
        push([
          {
            text: 'decrypt: use o app MINIGAME quando o objetivo estiver ativo',
            tone: 'err',
          },
          {
            text: 'arquivo alvo: ~/Downloads/ruby_pendrive.enc',
            tone: 'dim',
          },
        ]);
        break;
      case 'neofetch':
      case 'screenfetch':
        push([
          {
            text: `          .xdARK.           ${user}@${HOST}`,
            tone: 'accent',
          },
          { text: '       .dOOOOOOk.          -------------' },
          { text: '      cOOOOOOOOOOc         OS: Darksoot' },
          { text: '     ;OOOOOOOOOOOOl        Host: terminal-app' },
          { text: '     xOOOOOOOOOOOOk        Kernel: 5.9.0-soot' },
          { text: '     kOOOOOOOOOOOOx        Shell: zsh 5.9' },
          { text: '     :OOOOOOOOOOOO;        Terminal: zsh' },
          { text: "      'dOOOOOOOOOd'        Theme: soot-night" },
          { text: "        'ckOOkc'           CPU: narrative unit" },
          { text: '                           Memory: classified' },
        ]);
        break;
      default:
        push([{ text: `zsh: command not found: ${cmd}`, tone: 'err' }]);
        break;
    }
  };

  const onSubmit = () => {
    const value = input;
    setInput('');
    run(value);
  };

  const onKeyHistory = (dir: 'up' | 'down') => {
    if (history.length === 0) return;
    if (dir === 'up') {
      const next =
        histIdx == null ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(next);
      setInput(history[next] ?? '');
    } else {
      if (histIdx == null) return;
      const next = histIdx + 1;
      if (next >= history.length) {
        setHistIdx(null);
        setInput('');
      } else {
        setHistIdx(next);
        setInput(history[next] ?? '');
      }
    }
  };

  if (!user) {
    return (
      <View style={[styles.wrap, styles.loading]}>
        <ActivityIndicator color="#5ce1ff" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.titleBar, { paddingTop: topInset + 8 }]}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={styles.titleBtn}
          accessibilityLabel="Voltar"
        >
          <Ionicons name="chevron-back" size={22} color="#c8c8cc" />
        </Pressable>
        <Text style={styles.titleText} numberOfLines={1}>
          zsh — {user}@{HOST}
        </Text>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={styles.titleBtn}
          accessibilityLabel="Fechar"
        >
          <Ionicons name="close" size={20} color="#c8c8cc" />
        </Pressable>
      </View>

      <Pressable
        style={styles.screen}
        onPress={() => inputRef.current?.focus()}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {lines.map((line) => (
            <Text
              key={line.id}
              style={[
                styles.line,
                line.tone === 'err' && styles.err,
                line.tone === 'dim' && styles.dim,
                line.tone === 'accent' && styles.accent,
              ]}
              selectable
            >
              {line.text || ' '}
            </Text>
          ))}

          <View style={styles.inputRow}>
            <Text style={styles.prompt}>{prompt}</Text>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={onSubmit}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              blurOnSubmit={false}
              caretHidden={false}
              selectionColor="#5ce1ff"
              placeholderTextColor="#3a3a40"
              returnKeyType="send"
              importantForAutofill="no"
            />
          </View>
        </ScrollView>
      </Pressable>

      <View style={styles.tools}>
        <Pressable onPress={() => onKeyHistory('up')} style={styles.toolBtn}>
          <Ionicons name="chevron-up" size={18} color="#9a9aa0" />
        </Pressable>
        <Pressable onPress={() => onKeyHistory('down')} style={styles.toolBtn}>
          <Ionicons name="chevron-down" size={18} color="#9a9aa0" />
        </Pressable>
        <Pressable
          onPress={() => {
            setInput('');
            run('clear');
          }}
          style={styles.toolBtn}
        >
          <Text style={styles.toolLabel}>clear</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setInput('');
            run('help');
          }}
          style={styles.toolBtn}
        >
          <Text style={styles.toolLabel}>help</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0b0c0f' },
  loading: { alignItems: 'center', justifyContent: 'center' },
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#22232a',
    backgroundColor: '#12131a',
  },
  titleBtn: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    flex: 1,
    textAlign: 'center',
    color: '#d0d0d6',
    fontFamily: MONO,
    fontSize: 13,
  },
  screen: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 20,
  },
  line: {
    color: '#d7d7db',
    fontFamily: MONO,
    fontSize: 13,
    lineHeight: 19,
  },
  err: { color: '#ff6b7a' },
  dim: { color: '#7a7a82' },
  accent: { color: '#8cf5c0' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 2,
  },
  prompt: {
    color: '#5ce1ff',
    fontFamily: MONO,
    fontSize: 13,
    lineHeight: 19,
  },
  input: {
    flexGrow: 1,
    minWidth: 80,
    color: '#f2f2f4',
    fontFamily: MONO,
    fontSize: 13,
    lineHeight: 19,
    padding: 0,
    margin: 0,
  },
  tools: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#22232a',
    backgroundColor: '#12131a',
    paddingBottom: 18,
  },
  toolBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1a1b22',
  },
  toolLabel: {
    color: '#9a9aa0',
    fontFamily: MONO,
    fontSize: 12,
  },
});
