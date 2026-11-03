import { setConsoleFunction } from "three";

// three r183 deprecated Clock, but @react-three/fiber 9.8.2 still constructs one
// internally per <Canvas>. Route three's console output through its official
// interception hook and drop exactly that message; remove once R3F stops using Clock (v10).
const clockDeprecationPrefix = "THREE.Clock: This module has been deprecated";

setConsoleFunction((type, message, ...params) => {
  if (type === "warn" && message.startsWith(clockDeprecationPrefix)) return;
  console[type](message, ...params);
});
