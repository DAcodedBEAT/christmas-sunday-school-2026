import assert from "node:assert/strict";
import { test } from "node:test";
import { createJoyConInput } from "../src/input/joycon.js";

const LEFT = 0x2006;
const RIGHT = 0x2007;
const NINTENDO = 0x057e;

class FakeJoyCon extends EventTarget {
  constructor(device) {
    super();
    this.device = device;
  }
  async open() {}
  async enableStandardFullMode() {}
  async enableIMUMode() {}
}

const library = { JoyConLeft: FakeJoyCon, JoyConRight: FakeJoyCon };
const device = (productId, vendorId = NINTENDO) => ({ vendorId, productId });
const settle = () => new Promise((resolve) => setImmediate(resolve));

function withHid(granted, run) {
  const hid = new EventTarget();
  hid.getDevices = async () => granted;
  hid.requestCalls = [];
  hid.picks = [];
  hid.requestDevice = async (options) => {
    hid.requestCalls.push(options);
    return hid.picks;
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: { hid }, configurable: true });
  const restore = () =>
    original
      ? Object.defineProperty(globalThis, "navigator", original)
      : delete globalThis.navigator;
  const input = createJoyConInput({ importer: async () => library });
  return Promise.resolve(run({ hid, input })).finally(restore);
}

const fire = (hid, type, target) => {
  const event = new Event(type);
  event.device = target;
  hid.dispatchEvent(event);
};

test("connect asks for Joy-Con product ids only", () =>
  withHid([], async ({ hid, input }) => {
    await input.connect();
    assert.deepEqual(hid.requestCalls[0].filters, [
      { vendorId: NINTENDO, productId: LEFT },
      { vendorId: NINTENDO, productId: RIGHT },
    ]);
  }));

test("the first connected Joy-Con takes Gold and the next takes Blue", () =>
  withHid([], async ({ hid, input }) => {
    hid.picks = [device(RIGHT)];
    await input.connect();
    assert.deepEqual(input.status(), ["connected", "none"]);
    hid.picks = [device(LEFT)];
    await input.connect();
    assert.deepEqual(input.status(), ["connected", "connected"]);
    assert.equal(await input.connect(), false);
  }));

test("a controller that is not a Joy-Con is never seated", () =>
  withHid([], async ({ hid, input }) => {
    hid.picks = [device(0x2009)];
    await input.connect();
    assert.deepEqual(input.status(), ["none", "none"]);
  }));

test("the same device is never seated twice", () =>
  withHid([], async ({ hid, input }) => {
    hid.picks = [device(LEFT)];
    await input.connect();
    await input.connect();
    assert.deepEqual(input.status(), ["connected", "none"]);
  }));

test("a disconnect frees the seat for the next Joy-Con", () =>
  withHid([], async ({ hid, input }) => {
    const first = device(LEFT);
    hid.picks = [first, device(RIGHT)];
    await input.connect();
    fire(hid, "disconnect", first);
    assert.deepEqual(input.status(), ["none", "connected"]);
    hid.picks = [device(LEFT)];
    await input.connect();
    assert.deepEqual(input.status(), ["connected", "connected"]);
  }));

test("Joy-Cons granted earlier are seated at startup and by reconnectGranted", () =>
  withHid([device(LEFT), device(RIGHT), device(0x2009)], async ({ input }) => {
    await settle();
    assert.deepEqual(input.status(), ["connected", "connected"]);
    await input.reconnectGranted();
    assert.deepEqual(input.status(), ["connected", "connected"]);
  }));

test("a Joy-Con that reconnects is seated again by the connect event", () =>
  withHid([], async ({ hid, input }) => {
    const joyCon = device(LEFT);
    fire(hid, "connect", joyCon);
    await settle();
    assert.deepEqual(input.status(), ["connected", "none"]);
    fire(hid, "disconnect", joyCon);
    fire(hid, "connect", joyCon);
    await settle();
    assert.deepEqual(input.status(), ["connected", "none"]);
  }));
