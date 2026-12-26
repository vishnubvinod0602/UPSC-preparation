import process from "node:process";
const major = Number(process.versions.node.split(".")[0]);
const [majorMin, minorMin, patchMin] = [22, 16, 0];
const [majorNow, minorNow, patchNow] = process.versions.node.split(".").map(Number);
const tooOld = majorNow < majorMin ||
  (majorNow === majorMin && (minorNow < minorMin || (minorNow === minorMin && patchNow < patchMin)));
if (major !== 22 || tooOld) {
  console.error(`Unsupported Node.js ${process.versions.node}. Use Node.js 22.16.0 or newer within major version 22.`);
  process.exit(1);
}
console.log(`Build runtime: Node.js ${process.versions.node}`);
