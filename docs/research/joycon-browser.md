# Joy-Cons in Chrome on a Mac

Researched 2026-12-17 from Chromium source, Chrome and MDN documentation and library READMEs. Nothing here was tested on hardware during research; items marked "unconfirmed" need a check with real Joy-Cons.

## Gamepad API

- Chromium has a Nintendo driver that recognises a single Joy-Con L (`0x2006`) or R (`0x2007`) over Bluetooth ([nintendo_controller.cc](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/nintendo_controller.cc)).
- It gives buttons, the stick and rumble. It gives no motion data.
- Chrome hides a gamepad until a button on it is pressed.
- Unconfirmed: behaviour on macOS, the `mapping` value for a single Joy-Con, and when Chrome merges two Joy-Cons into one pad.

## WebHID

- In Chrome since version 89 ([Chrome docs](https://developer.chrome.com/docs/capabilities/hid)). Not in Firefox or Safari.
- `requestDevice()` needs a user gesture and shows a chooser per device. `getDevices()` returns devices already granted.
- Needs a secure context; `http://localhost` counts. Serve the game from localhost, not `file://`.
- Unconfirmed: whether a grant survives a page reload on macOS.

## joy-con-webhid

- [tomayac/joy-con-webhid](https://github.com/tomayac/joy-con-webhid), Apache-2.0.
- Buttons, sticks, accelerometer, gyroscope, rumble. About 60 events a second.
- Original Joy-Cons only. Switch 2 Joy-Cons use a different protocol and are not supported.
- A Joy-Con R sometimes reports the product name "Wireless Gamepad", so do not filter on the name.
- Joy-Cons must be paired one at a time. They sleep when idle.
- Unconfirmed: whether Gamepad API and WebHID can read the same Joy-Con at once. Chrome's driver already opens the device, so the two may conflict.

## Bluetooth on macOS

- Pairing: hold the sync button on the rail until the lights run, then choose the Joy-Con in System Settings, Bluetooth.
- Pairing with the Mac drops the pairing with the Switch. Re-attach the Joy-Cons to the console afterwards.
- One report of about 0.25 s lag on macOS Sequoia ([Apple discussion](https://discussions.apple.com/thread/255996722)). No measured limit on how many can connect.

## What each approach can do

| Mechanic                       | Gamepad API | WebHID |
| ------------------------------ | ----------- | ------ |
| Button press, mash, quick-draw | yes         | yes    |
| Shake, tilt, hold still        | no          | yes    |

## Decision

- Keyboard input always works and is the fallback.
- Joy-Cons are read through WebHID alone, which gives both buttons and motion and avoids the two-API conflict.
- The host can award any round by hand if a controller fails.
