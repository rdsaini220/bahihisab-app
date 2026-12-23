const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function load(file, dependencies = {}) {
  const output = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(output, {
    module,
    exports: module.exports,
    __DEV__: false,
    console,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return module.exports;
}
const paths = load('src/core/navigation/paths.ts');
const { routes } = load('src/core/navigation/routes.ts', { './paths': paths });
const { getNotificationTarget, normalizeNotificationData } = load(
  'src/features/notifications/utils/notificationTarget.ts',
  { '@/core/navigation/routes': { routes } }
);
const cases = [
  [
    { notification_type: 'GROUP_CREATED', group_id: 'g1', transaction_id: 't1' },
    routes.group.detail('g1'),
  ],
  [{ type: 'GROUP_UPDATE', entity_id: 'g1' }, routes.group.detail('g1')],
  [{ type: 'MEMBER_ADDED', group_id: 'g1' }, routes.group.detail('g1')],
  [
    { notification_type: 'TRANSACTION_CREATED', transaction_id: 't1', group_id: 'g1' },
    routes.transaction.detail('t1', { groupId: 'g1' }),
  ],
  [{ type: 'TRANSACTION_UPDATED', entity_id: 't1' }, routes.transaction.detail('t1')],
  [{ type: 'TRANSACTION_ADD', transaction_id: 123 }, routes.transaction.detail('123')],
  [
    { metadata: JSON.stringify({ notification_type: 'GROUP_CREATED', entity_id: 'g1' }) },
    routes.group.detail('g1'),
  ],
  [
    { metadata: { notification_type: 'TRANSACTION_UPDATED', transaction_id: 't1' } },
    routes.transaction.detail('t1'),
  ],
  [
    { notification_type: 'SETTLEMENT_CREATED', transaction_id: 't1', group_id: 'g1' },
    routes.transaction.detail('t1', { groupId: 'g1' }),
  ],
  [{ notification_type: 'SETTLEMENT_CREATED', group_id: 'g1' }, routes.group.detail('g1')],
  [
    { notification_type: 'TRANSACTION_DELETED', transaction_id: 't1', group_id: 'g1' },
    routes.group.detail('g1'),
  ],
  [{ notification_type: 'TRANSACTION_DELETE', transaction_id: 't1' }, routes.transaction.all],
  [
    { notification_type: 'GROUP_DELETED', group_id: 'g1' },
    routes.tabs.groupFriend({ tab: 'groups' }),
  ],
  [{ metadata: '{invalid json', transaction_id: 'null' }, routes.tabs.activity],
  [undefined, routes.tabs.activity],
];
for (const [data, expected] of cases) {
  assert.equal(
    JSON.stringify(getNotificationTarget(data).route),
    JSON.stringify(expected),
    JSON.stringify(data)
  );
}
assert.equal(normalizeNotificationData({ metadata: '{bad', group_id: 'g1' }).group_id, 'g1');
console.log(`Notification routing: ${cases.length} cases passed; malformed metadata handled.`);
