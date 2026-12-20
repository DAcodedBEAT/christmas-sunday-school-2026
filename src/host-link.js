export const HOST_CHANNEL = "follow-the-story-host";
const HOST_COMMANDS = [
  "advance",
  "back",
  "awardGold",
  "awardBlue",
  "awardBoth",
  "replay",
  "skip",
  "toggleMusic",
  "jumpTo",
  "restart",
  "setEndBy",
  "calibrateLevel",
  "calibrateTiltedRight",
  "adoptJoyCons",
  "startMicrophone",
  "testChime",
];
const STATUS_EVERY_MILLISECONDS = 500;

const randomId = () => Math.random().toString(36).slice(2);

export function serveHostView({
  channel,
  commands,
  status,
  every = setInterval,
  gameId = randomId(),
}) {
  const sendStatus = () => channel.postMessage({ type: "status", id: gameId, status: status() });
  channel.onmessage = ({ data }) => {
    if (data?.type === "hello") return sendStatus();
    const known = data?.type === "command" && HOST_COMMANDS.includes(data.command);
    if (!known || data.id !== gameId || !Object.hasOwn(commands, data.command)) return;
    commands[data.command](data.argument);
    sendStatus();
  };
  every(sendStatus, STATUS_EVERY_MILLISECONDS);
  return { sendStatus };
}

const GAME_FRESH_MILLISECONDS = 2500;

export function connectHostView({
  channel,
  onStatus,
  onOtherGame = () => {},
  clock = () => Date.now(),
}) {
  const games = new Map();
  let lockedId = null;
  let chosenByHost = false;
  const freshIds = () =>
    [...games].filter(([, { at }]) => clock() - at <= GAME_FRESH_MILLISECONDS).map(([id]) => id);
  const isVisible = (id) => games.get(id)?.status?.visible !== false;
  const bestOf = (ids) => ids.find(isVisible) ?? ids[0] ?? null;
  const follow = () => {
    const fresh = freshIds();
    const lost = !fresh.includes(lockedId);
    const hiddenWhileAnotherShows = !chosenByHost && !isVisible(lockedId) && fresh.some(isVisible);
    if (lost || hiddenWhileAnotherShows) {
      lockedId = bestOf(fresh);
      chosenByHost = false;
    }
    return fresh.filter((id) => id !== lockedId);
  };
  channel.onmessage = ({ data }) => {
    if (data?.type !== "status") return;
    games.set(data.id, { status: data.status, at: clock() });
    const others = follow();
    if (data.id === lockedId) onStatus(data.status);
    if (others.length) onOtherGame({ hiddenOnly: !others.some(isVisible) });
  };
  channel.postMessage({ type: "hello" });
  return {
    unlock() {
      lockedId = null;
      chosenByHost = false;
    },
    followOther() {
      const fresh = freshIds();
      lockedId = fresh[(fresh.indexOf(lockedId) + 1) % fresh.length] ?? lockedId;
      chosenByHost = true;
    },
    send(command, argument) {
      if (lockedId !== null)
        channel.postMessage({ type: "command", id: lockedId, command, argument });
    },
  };
}
