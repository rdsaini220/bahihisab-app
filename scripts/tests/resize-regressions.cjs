/* global __dirname */
// Logic regressions; native display zoom still needs a device test.
// Run: node --test scripts/tests/resize-regressions.cjs
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function harness(file, mocks) {
  const slots = [];
  let cursor = 0;
  let effects = [];
  const timers = new Map();
  let timerId = 0;
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    memo: (component) => component,
    useCallback: (callback) => callback,
    useState: (initial) => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], (next) => {
        slots[index] = typeof next === 'function' ? next(slots[index]) : next;
      }];
    },
    useRef: (current) => {
      const index = cursor++;
      return slots[index] ?? (slots[index] = { current });
    },
    useEffect: (effect, deps) => {
      const index = cursor++;
      const previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
        effects.push(() => {
          previous?.cleanup?.();
          slots[index] = { deps, cleanup: effect() };
        });
      }
    },
  };
  react.default = react;
  const filename = path.resolve(__dirname, '../..', file);
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
    fileName: filename,
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require: (name) => {
      if (name === 'react') return react;
      if (name.endsWith('.png')) return name;
      assert.ok(name in mocks, `Missing mock: ${name}`);
      return mocks[name];
    },
    setTimeout: (callback) => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: (id) => timers.delete(id),
  }, { filename });
  return {
    exports,
    render: (component, props = {}) => {
      cursor = 0;
      effects = [];
      const tree = component(props);
      effects.forEach((effect) => effect());
      return tree;
    },
    flushTimers: () => {
      const pending = [...timers.values()];
      timers.clear();
      pending.forEach((callback) => callback());
    },
  };
}

const native = {
  View: 'View', Text: 'Text', Image: 'Image', TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView', Modal: 'Modal', FlatList: 'FlatList',
  StyleSheet: { create: (styles) => styles, flatten: (styles) => styles },
  Keyboard: { dismiss() {}, addListener: () => ({ remove() {} }) },
};
const theme = { useTheme: () => ({ isDark: false, colors: { primary: 'primary', card: 'card', white: 'white' } }) };
const routing = { useRouter: () => ({ push() {} }) };

function find(tree, type) {
  if (!tree || typeof tree !== 'object') return undefined;
  if (tree.type === type) return tree;
  return tree.props?.children.flat(Infinity).map((child) => find(child, type)).find(Boolean);
}

test('tab bar respects narrower parents and handles grow → shrink → grow without width oscillation', () => {
  let width = 390;
  const h = harness('src/components/ui/organisms/MainTabs/index.tsx', {
    'react-native': { ...native, useWindowDimensions: () => ({ width }) },
    '@expo/vector-icons': { Ionicons: 'Icon' },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    'react-native-reanimated': {
      default: { View: 'AnimatedView' },
      useSharedValue: (value) => ({ value }), useAnimatedStyle: (callback) => callback(),
      withTiming: (value) => value, Easing: { out: (value) => value, quad: 0 },
    },
    'expo-router': routing,
    'react-native-svg': { default: 'Svg', Path: 'Path' },
    'expo-haptics': {},
    '@/core/navigation/routes': {},
    '@/core/hooks/useTheme': theme,
    '@/core/store/ui.store': { useUIStore: (select) => select({ isTabBarHidden: false }) },
    '@/core/constants/layout': { SAFE_AREA_CONFIG: { TAB_BAR_BASE_HEIGHT: 72 } },
  });
  const props = {
    state: { routes: [{ name: 'home', key: 'home' }], index: 0 },
    descriptors: { home: { options: {} } }, navigation: {},
  };
  const render = () => h.render(h.exports.default, props);
  let tree = render();
  for (const next of [390, 600, 320, 600, 390]) {
    width = next;
    tree = render();
    assert.equal(find(tree, 'Svg').props.width, next);
    tree.props.onLayout({ nativeEvent: { layout: { width: next - 24 } } });
    for (let repeat = 0; repeat < 3; repeat++) {
      tree = render();
      assert.equal(find(tree, 'Svg').props.width, next - 24);
    }
  }
  tree.props.onLayout({ nativeEvent: { layout: { width: 0 } } });
  assert.equal(find(render(), 'Svg').props.width, 366);
});

test('Groups/Friends keeps a swiped-to Friends page aligned across resize with and without route params', () => {
  for (const tab of [undefined, 'groups']) {
    let width = 390;
    const h = harness('src/features/group-friend/screens/GroupFriendScreen.tsx', {
      'react-native': { ...native, useWindowDimensions: () => ({ width }) },
      'expo-router': { ...routing, useLocalSearchParams: () => ({ tab }) },
      '@/features/friends/screens/FriendsScreen': { FriendsScreen: 'FriendsScreen' },
      '@/features/groups/screens/GroupsScreen': { GroupsScreen: 'GroupsScreen' },
      '@/components/ui/atoms/Text': { Text: 'Text' },
      '@/core/hooks/useTheme': theme,
      '@/components/ui/organisms/Header': { Header: 'Header' },
      '@/components/ui/templates/ScreenContainer': { ScreenContainer: 'ScreenContainer' },
      '@expo/vector-icons': { Ionicons: 'Icon' },
      '@/core/navigation/routes': {},
    });
    const render = () => h.render(h.exports.GroupFriendScreen);
    let tree = render();
    const offsets = [];
    find(tree, 'ScrollView').props.ref.current = { scrollTo: ({ x }) => offsets.push(x) };
    h.flushTimers();
    find(tree, 'ScrollView').props.onScroll({ nativeEvent: { contentOffset: { x: width } } });
    render();
    for (const next of [600, 320, 390]) {
      width = next;
      tree = render();
      h.flushTimers();
      assert.equal(offsets.at(-1), next);
      assert.equal(find(tree, 'ScrollView').props.children[1].props.style.width, next);
    }
  }
});

test('receipt viewer resizes page offsets and preserves the current image', () => {
  let width = 390;
  const h = harness('src/components/ui/modals/GlobalImageViewer.tsx', {
    'react-native': { ...native, useWindowDimensions: () => ({ width }) },
    'expo-image': { Image: 'Image' },
    '@/core/store/imageViewer.store': { useImageViewerStore: () => ({ visible: true, images: ['a', 'b', 'c'], initialIndex: 0, close() {} }) },
    '@/components/ui/organisms/Header': { Header: 'Header' },
  });
  const render = () => h.render(h.exports.GlobalImageViewer);
  let list = find(render(), 'FlatList');
  const indexes = [];
  list.props.ref.current = { scrollToIndex: ({ index }) => indexes.push(index) };
  h.flushTimers();
  list.props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 780 } } });
  for (const next of [600, 320, 390]) {
    width = next;
    list = find(render(), 'FlatList');
    h.flushTimers();
    assert.equal(indexes.at(-1), 2);
    assert.equal(list.props.getItemLayout(null, 2).offset, next * 2);
  }
});
