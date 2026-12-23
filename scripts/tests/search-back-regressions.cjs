/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function setup(canGoBack) {
  const actions = [];
  let hardwareBack;
  let cleanup;
  const react = {
    useCallback: (callback) => callback,
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
  };
  react.default = react;
  const router = {
    canGoBack: () => canGoBack,
    back: () => actions.push('back'),
    replace: (route) => actions.push(route),
  };
  const mocks = {
    react,
    'react-native': {
      View: 'View',
      FlatList: 'List',
      Pressable: 'BackButton',
      ActivityIndicator: 'Spinner',
      Keyboard: { dismiss: () => actions.push('dismissKeyboard') },
      BackHandler: {
        addEventListener: (_, handler) => {
          hardwareBack = handler;
          return { remove: () => actions.push('unsubscribe') };
        },
      },
    },
    'expo-router': {
      useRouter: () => router,
      useFocusEffect: (effect) => {
        cleanup = effect();
      },
    },
    '@expo/vector-icons': { Ionicons: 'Icon' },
    '@/core/navigation/routes': { routes: { tabs: { home: '/home' } } },
    '@/core/hooks/useSafeAreaPadding': {
      useSafeAreaPadding: () => ({
        headerTopPadding: 24,
        normalScrollStyle: { paddingBottom: 16 },
      }),
    },
    '@/core/hooks/useTheme': {
      useTheme: () => ({ colors: { gray: { 600: 'muted' }, primary: 'primary' } }),
    },
    '../hooks/useSearch': {
      useSearch: () => ({
        query: '',
        setQuery() {},
        isLoading: false,
        hasResults: false,
        listData: [],
      }),
    },
    '@/components/ui/templates/ScreenContainer': { ScreenContainer: 'Screen' },
    '@/components/ui/templates/AppContainer': { AppContainer: 'Container' },
    '@/core/constants/layout': { SAFE_AREA_CONFIG: { SCREEN_PADDING_HORIZONTAL: 16 } },
    '@/components/ui/atoms/Text': { Text: 'Text' },
    '@/components/ui/molecules/SearchBar': { SearchBar: 'Search' },
    '@/features/groups/components/GroupCard': { GroupCard: 'Group' },
    '@/components/feedback/EmptyState': { EmptyState: 'Empty' },
  };
  const filename = path.resolve(__dirname, '../../src/features/search/screens/SearchScreen.tsx');
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  });
  const exports = {};
  vm.runInNewContext(
    outputText,
    {
      exports,
      require: (name) => {
        assert.ok(name in mocks, `Missing mock: ${name}`);
        return mocks[name];
      },
    },
    { filename }
  );
  const tree = exports.SearchScreen();
  const button = tree.props.children[0].props.children[0];
  return { actions, button, hardwareBack: () => hardwareBack(), cleanup: () => cleanup() };
}

test('Search header back preserves existing history and dismisses the keyboard', () => {
  const h = setup(true);
  h.button.props.onPress();
  assert.deepEqual(h.actions, ['dismissKeyboard', 'back']);
});

test('Search launched without a history returns to Home instead of getting stuck', () => {
  const h = setup(false);
  h.button.props.onPress();
  assert.deepEqual(h.actions, ['dismissKeyboard', '/home']);
});

test('hardware back delegates normal history and falls back to Home for a root Search route', () => {
  assert.equal(setup(true).hardwareBack(), false);
  const h = setup(false);
  assert.equal(h.hardwareBack(), true);
  assert.deepEqual(h.actions, ['dismissKeyboard', '/home']);
  h.cleanup();
  assert.equal(h.actions.at(-1), 'unsubscribe');
});
