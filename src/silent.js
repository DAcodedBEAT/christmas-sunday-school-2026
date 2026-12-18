const SWITCH = "sound";
const OFF = "off";

export function soundIsOff(search = globalThis.location?.search ?? "") {
  return new URLSearchParams(search).get(SWITCH) === OFF;
}
