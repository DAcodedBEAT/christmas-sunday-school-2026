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
];
const STATUS_EVERY_MILLISECONDS = 500;

export function serveHostView({ channel, commands, status, every = setInterval }) {
  const sendStatus = () => channel.postMessage({ type: "status", status: status() });
  channel.onmessage = ({ data }) => {
    if (data?.type === "hello") return sendStatus();
    const known = data?.type === "command" && HOST_COMMANDS.includes(data.command);
    if (!known || !Object.hasOwn(commands, data.command)) return;
    commands[data.command](data.argument);
    sendStatus();
  };
  every(sendStatus, STATUS_EVERY_MILLISECONDS);
  return { sendStatus };
}

export function connectHostView({ channel, onStatus }) {
  channel.onmessage = ({ data }) => data?.type === "status" && onStatus(data.status);
  channel.postMessage({ type: "hello" });
  return {
    send: (command, argument) => channel.postMessage({ type: "command", command, argument }),
  };
}
