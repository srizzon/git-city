// Stand-in for optional deps that wallet/logging libs import but never need in the
// browser (pino-pretty, React Native async storage). Turbopack's resolveAlias has no
// `false`, so it points them here; webpack keeps its `false` alias.
const empty = {};
export default empty;
