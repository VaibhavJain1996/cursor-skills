const COMMANDS = [
  { name: 'run', re: /^run\s+#?(\d+)\s*$/i },
  { name: 'approved', re: /^approved\s+#?(\d+)\s*$/i },
  { name: 'changes', re: /^changes\s+#?(\d+)\s*:\s*(.+)$/i },
  { name: 'cancel', re: /^cancel\s+#?(\d+)\s*$/i },
  { name: 'push', re: /^push\s+#?(\d+)\s*$/i },
  { name: 'resume', re: /^resume\s+#?(\d+)\s*$/i },
  { name: 'unlock', re: /^unlock\s+#?(\d+)\s*$/i },
];

export function parseChatCommand(text) {
  const raw = String(text ?? '').trim();
  for (const command of COMMANDS) {
    const match = raw.match(command.re);
    if (!match) continue;
    return {
      name: command.name,
      storyId: match[1],
      notes: match[2] ? match[2].trim() : null,
      raw,
    };
  }
  return null;
}

export function statusReply(storyId, status) {
  if (status === 'running') return `US #${storyId} is in progress`;
  if (status === 'awaiting_review') return `US #${storyId} is awaiting review`;
  if (status === 'interrupted') return `US #${storyId} is interrupted; send Resume ${storyId} or Cancel ${storyId}`;
  if (status === 'awaiting_handoff') return `US #${storyId} is awaiting handoff; send Push ${storyId} or Cancel ${storyId}`;
  return `US #${storyId} is ${status}`;
}
