/* Nomad Messages 1.1.2 — Help topics (built into the page, so they work offline in N-Messages). */
window.NM_HELP = [
{ id: 'convs', title: 'Conversations: Everyone, direct messages, groups', words: 'chat new group dm direct pin mute leave members add remove delete',
  html: '<ul><li><b>Everyone</b> is a group chat with every person in it. It makes itself.</li>' +
    '<li><b>+ New › 👤 Direct message</b>: pick one person. Only the two of you are in it (Admins can read it too, unless an Admin turned that off: see Who sees what).</li>' +
    '<li><b>+ New › 👥 Group chat</b>: give it a name and an emoji, then tick the people. You are included.</li>' +
    '<li><b>ⓘ</b> (or tap the chat\'s name) opens the details: 🔕 Mute on this device, 📌 Pin to the top, members, pictures, search, export, leave, delete.</li>' +
    '<li>Anyone in a group can <b>+ Add</b> people. Only the person who made it, or an Admin, can remove people or delete the group.</li></ul>' },
{ id: 'messages', title: 'Messages: reply, react, edit, delete, Seen by', words: 'send enter shift reply react reaction emoji edit delete seen read typing copy',
  html: '<ul><li><b>Enter</b> sends; <b>Shift+Enter</b> starts a new line (you can switch this in ⚙ › This device).</li>' +
    '<li>On a computer, <b>hover</b> over a message for 👍 ❤️ 😂 😮 😢 🙏, ➕ any emoji, ↩ Reply and ⋯ More. On a phone, <b>press and hold</b> a message.</li>' +
    '<li><b>Reply</b> shows a strip of the original above your message; click it to jump there.</li>' +
    '<li><b>Reactions</b> show inside the message bubble, under the words, beside the time (👍 2 ❤️ 1). Your own are tinted blue. Hover (or press and hold) to see who reacted; tap one to add or take off yours.</li>' +
    '<li><b>Edit</b> your own message (it shows "edited"). Tip: ↑ in an empty box edits your last message. <b>Esc</b> cancels.</li>' +
    '<li><b>Delete</b> your own message; it shows "Message deleted" for everyone. Admins can delete any message.</li>' +
    '<li><b>Seen by</b>: small round faces under a message show who has read up to there.</li></ul>' },
{ id: 'pictures', title: 'Pictures and the viewer', words: 'picture photo camera image paste drag viewer download save gallery',
  html: '<ul><li><b>🖼</b> picks pictures (up to 6 per message). You can also drag pictures in or paste one.<span class="nmapp"> In N-Messages, <b>📷</b> takes a photo.</span></li>' +
    '<li>Pictures are shrunk before sending, so they send fast.</li>' +
    '<li>Click a picture to see it whole. ‹ › or swipe for the others. <b>⬇ Download</b><span class="nmapp"> (or <b>💾 Save to phone</b> in N-Messages)</span>.</li>' +
    '<li class="nmapp">In Gallery or Files on Android: <b>Share ▸ N-Messages</b>, then pick the chat.</li>' +
    '<li>HEIC photos from an iPhone or Mac may not open in Firefox: export them as JPEG first.</li></ul>' },
{ id: 'emojis', title: 'Emojis and typing shortcuts', words: 'emoji smiley shortcut colon skin tone',
  html: '<ul><li><b>😊</b> opens the emoji picker (built in, works offline): tabs, search by name, Recently used, ✋ skin tone.</li>' +
    '<li>Type <b>:</b> and 2 letters, e.g. <code>:piz</code>, then ↑ ↓ and Enter to insert 🍕.</li>' +
    '<li><code>:)</code> <code>:(</code> <code>&lt;3</code> turn into 🙂 🙁 ❤️ when you send (⚙ › This device › Emoji shortcuts).</li></ul>' },
{ id: 'search', title: 'Search', words: 'find search words person',
  html: '<ul><li>Type in the search box above the chat list. It filters chat names at once.</li>' +
    '<li>Press <b>Enter</b> to search the words inside your messages. Pick <b>Anyone</b> or one person. Admins can tick <b>All conversations</b>.</li>' +
    '<li>Click a result to open the chat at that message.</li></ul>' },
{ id: 'sounds', title: 'Sounds, custom tones and muting', words: 'sound tone ring my sounds custom upload mp3 wav notification mute silent chat',
  html: '<ul><li><b>⚙ › This device › New-message sound</b> is this device\'s default sound: a built-in sound, one of <b>🎵 My sounds</b>, or Off.</li>' +
    '<li><b>＋ Add my own sound…</b> uploads an MP3, WAV, OGG or M4A file up to 1 MB (longer files play only the first 10 seconds). Your sounds are kept on nomad1 with your profile (up to 5), so they are there in every browser you sign in on<span class="nmapp"> and in N-Messages</span>. Rename or delete them in ⚙ › My profile › 🎵 My sounds.</li>' +
    '<li><b>A sound for one chat</b>: that chat\'s ⓘ › 🔔 <b>Sound for this chat on this device</b>. "Same as this device" uses the default.</li>' +
    '<li>Each device chooses its own sounds. Changing one device never changes another.</li>' +
    '<li><b>🔕 Mute on this device</b> (ⓘ) silences a chat completely on this device.</li>' +
    '<li>Browsers play sounds only after you have clicked the page once (the yellow bar). Sounds play only while Nomad Messages is open in a tab.</li>' +
    '<li><b>🔔 Tell me when someone reacts to my messages</b> (⚙ › This device, on to start): when someone reacts to one of <b>your</b> messages, the chat\'s sound plays and a note says who reacted<span class="nmapp"> (in N-Messages, a notification even when the app is closed)</span>. Each device keeps its own choice. Muted chats stay quiet.</li></ul>' },
{ id: 'pins', title: 'PINs and signing in', words: 'pin sign in out switch person lock forgot no pin',
  html: '<ul><li>Each person has a PIN of 4 to 8 digits. Nobody can read it, not even an Admin.</li>' +
    '<li><b>No PIN for me</b> (⚙ › My profile): tapping your name signs you straight in.</li>' +
    '<li>Admins can <b>Turn off PINs for everyone</b>; <b>Keep the Admin PIN on</b> then keeps the Admin PIN.</li>' +
    '<li>5 wrong PINs lock that name for 1 minute. Forgot your PIN? An Admin gives you a temporary one (⚙ › People › Reset PIN).</li>' +
    '<li><b>Switch person</b> and <b>Sign out</b> are in your name button (top right).</li></ul>' },
{ id: 'admins', title: 'Who sees what (Admins)', words: 'admin privacy read all conversations hidden private',
  html: '<ul><li>Members see only the chats they are in.</li><li>To start, <b>Admins can read all conversations on this server</b>: the list has a section ⭐ All conversations (Admin). Opening one is read-only, and Admins don\'t show in Seen by.</li>' +
    '<li>An Admin can turn that off: see <b>Admins can read all conversations</b>. The sign-in screen and ℹ️ About always say which way it is set.</li>' +
    '<li>Admins manage people and PINs, sign-in settings, message cleanup and backups.</li></ul>' },
{ id: 'adminread', title: 'Admins can read all conversations (on or off)', words: 'admin read all conversations private privacy hide hidden direct message group toggle setting pin encryption backup',
  html: '<ul><li>⚙ › <b>🔑 Sign-in</b> › <b>Admins can read all conversations</b>. It is <b>on</b> to start. Changing it either way asks for the Admin\'s PIN.</li>' +
    '<li><b>On</b>: Admins can open every chat, including direct messages and groups they aren\'t in.</li>' +
    '<li><b>Off</b>: Admins see only the chats they are in. Other direct messages and groups don\'t show at all for Admins: not in the list, search, counts, export or ⚙ › 📡 Meshtastic, and they can\'t be opened, renamed or deleted by an Admin.</li>' +
    '<li>Turning it back <b>on</b> shows everything again. Nothing is deleted either way.</li>' +
    '<li><b>It is not encryption.</b> Messages are still saved on nomad1 and in backup files, so anyone who can sign in to nomad1 itself (SSH) or has a backup file can still read them. Keep nomad1 and your backup files safe.</li>' +
    '<li>Everyone can see the rule in force: it is written on the sign-in screen and in ❓ › ℹ️ About.</li></ul>' },
{ id: 'mesh', title: '📡 Meshtastic: the LoRa radio', words: 'meshtastic lora radio mesh base usb bridge t1000 node off grid hop range connect address port 4403 antenna',
  html: '<ul><li>Nomad Messages can use a <b>Meshtastic</b> radio plugged into nomad1 by USB (the <b>base radio</b>). People out of Wi-Fi range then still talk in the same chats, using the Meshtastic app on their phone with their own radio.</li>' +
    '<li>It is <b>off</b> to start. Everything works the same without a radio; only chats marked <b>📡</b> also go over it.</li>' +
    '<li>An Admin turns it on in ⚙ › <b>📡 Meshtastic</b>: tick <b>Use a Meshtastic radio</b>, leave the address as <b>auto</b> (port 4403) and Save. The bar turns 🟢 <b>Connected to</b> the base radio within a few seconds. <b>🔌 Test</b> checks something answers.</li>' +
    '<li><b>auto</b> means nomad1 itself, where the small <b>nomad-mesh-bridge</b> program passes the USB radio on to Nomad Messages (see the install directions).</li>' +
    '<li>🔴 <b>Not connected</b>: check the radio is plugged in and the bridge is running (<code>sudo docker ps</code> on nomad1). Messages wait (🕓📡) and go out when it\'s back.</li>' +
    '<li>The bridge (1.0.1 and newer) only lets <b>Docker apps on nomad1</b> connect, so other computers on the network can\'t use the base radio. <code>sudo docker logs nomad-mesh-bridge</code> shows "refused …" for anything it turned away; the install directions show how to add a trusted address with <code>ALLOW=</code>.</li>' +
    '<li>Messages hop from radio to radio across the mesh (3 hops to start, set on each radio). Put the base radio\'s antenna as high as you can.</li></ul>' },
{ id: 'meshchats', title: '📡 Which chats go over the radio', words: 'meshtastic radio channel everyone group direct message dm split long picture delivered ack failed retry kids simple waiting',
  html: '<ul><li><b>Everyone</b> goes over the radio\'s <b>primary channel (0)</b> when Meshtastic is turned on. On the public default channel (LongFast), strangers nearby can read it and write in it: for family only, use a private channel on all your radios.</li>' +
    '<li><b>Groups</b> stay on nomad1 until an Admin picks, in ⓘ or ⚙ › 📡 Meshtastic › Chats: a <b>radio channel</b> (everyone with that channel on their radio), or <b>each member\'s own radio</b> (sent as "[Group] Name: …"). One chat per channel.</li>' +
    '<li><b>Replies from a radio reach everyone</b> (1.1.1): when someone writes to the group from their radio, the message shows in the app and is also passed on to <b>every other member\'s radio</b> as "[Group] Name: …" (or on the group\'s channel). It isn\'t sent back to the radio it came from. Each copy uses airtime: with 4 radios in a group, one reply sends 3 radio messages.</li>' +
    '<li><b>Private?</b> "Each member\'s own radio" sends each person their own direct message, encrypted for their radio only (Meshtastic firmware 2.5 or newer on every radio); radios passing it along can\'t read it. A <b>channel</b> can be read by anyone with that channel\'s key, and the default LongFast key is public. On nomad1 the messages are saved like all others.</li>' +
    '<li><b>Direct messages</b> go to the other person\'s radio when they have one linked. An Admin can choose <b>Keep on nomad1 only</b>.</li>' +
    '<li>A chat that goes over the radio shows <b>📡</b> under its name, and a counter under the message box: a radio message holds about <b>200 bytes</b>, your name included. Longer messages go out as (1/3) (2/3) (3/3), a few seconds apart.</li>' +
    '<li><b>Pictures</b> go as "[📷 picture]". <b>Edits, deletes and reactions</b> stay on nomad1 (a radio message can\'t be taken back).</li>' +
    '<li>Beside the time: <b>🕓📡</b> waiting for the radio · <b>📡</b> sent · <b>✓📡</b> delivered · <b>⚠️📡</b> not confirmed (click it to send again) · <b>📡✕</b> stayed on nomad1. Messages that came in over the radio show <b>· 📡</b>.</li>' +
    '<li><b>Children</b> (Simple view) read radio messages, but their own stay on nomad1 unless an Admin ticks <b>Children can send over the radio</b>.</li></ul>' },
{ id: 'meshpos', title: '🧭 Radio positions on Nomad Navigator\'s map', words: 'position gps map navigator location where share key trail battery',
  html: '<ul><li>Nomad Messages listens to the <b>position reports</b> the radios send over the mesh, and the last positions the base radio knows when it connects.</li>' +
    '<li>⚙ › 📡 Meshtastic › <b>🧭 Share radio positions with Nomad Navigator</b>: press <b>Make one</b>, <b>📋 Copy</b>, tick the box and <b>Save</b>. Paste the same key in Nomad Navigator (⚙ › Admin › 📡 Radio positions › Shared key). Nomad Navigator chooses who can see them.</li>' +
    '<li>Any Meshtastic radio works if it sends its position on a channel the base radio shares: GPS radios (like the T1000-E), radios using a phone\'s location through the Meshtastic app, and radios with a fixed position. Set <b>position precision</b> to full on your private channel, or the dot shows only a rough area.</li>' +
    '<li>A dot moves as often as the radio sends its position (set in the Meshtastic app: Position › broadcast interval / smart position).</li>' +
    '<li>The <b>Position</b> column in ⚙ › 📡 Meshtastic › Radios shows when each radio last sent one. Up to 3 days of each radio\'s trail is kept on nomad1. Positions aren\'t in backups.</li></ul>' },
{ id: 'myradio', title: '📡 My radio: link it, and write from it', words: 'my radio link code meshtastic app reply @ # name group inbox unlink t1000 phone',
  html: '<ul><li>⚙ › 👤 My profile › <b>📡 My radio › Link my radio</b> shows a 4-digit code. In the <b>Meshtastic app</b> on your phone (connected to your radio), send the code as a <b>direct message to the base radio</b>. Your radio answers "✓ … this radio is now (your name)". An Admin can also match radios in ⚙ › 📡 Meshtastic › Radios.</li>' +
    '<li>Then your radio messages show under your name and picture, and your direct messages (and groups set to "each member\'s own radio") reach your radio. Untick <b>Send my chats to my radio too</b> if you don\'t want that.</li>' +
    '<li><b>Writing from the radio</b> (a direct message to the base radio):<ul><li><code>@Mom on my way</code> goes to your direct message with Mom.</li><li><code>#Camping fire at 8</code> goes to the Camping group.</li><li>Anything else is a <b>reply</b>: it goes to the chat that last sent your radio a message (for 60 minutes to start). In a group, the others get it on their radios too.</li><li>If there\'s none, it goes to a <b>📡 (your name)</b> chat with the Admins, and the radio gets a short tip.</li></ul></li>' +
    '<li>On the radio\'s <b>channel</b>, just type: it shows in the chat linked to that channel.</li>' +
    '<li>A radio nobody matched shows as its own 📡 person (it can\'t sign in). You can message it like anyone else.</li></ul>' },
{ id: 'android', app: true, title: 'N-Messages on Android', words: 'android phone app apk download qr notifications offline away waiting send server wifi update',
  html: '<ul><li><b>Getting the app</b>: ❓ Help › ℹ️ About, ⚙ › This device, or your name button › <b>📱 Get N-Messages for Android</b>. On a computer, <b>scan the QR code</b> with the phone\'s camera (no internet needed; the phone must be on the home Wi-Fi). If Play Protect warns: More details › Install anyway.</li>' +
    '<li><b>Notifications</b> with the app closed, one per chat. The lock screen shows only "New message from Ed". <b>Reply</b> and <b>Mark as read</b> are on the notification (unlock to reply).</li>' +
    '<li><b>Notification sound</b>: ⚙ › This device › 🔔 Notification sound (N-Messages sounds, My sounds, From this device…, Audio file…, Silent, Vibrate only). Each chat can have its own in its ⓘ panel.</li>' +
    '<li><b>Away from home</b>: everything is kept on the phone. Messages you send show 🕓 Waiting to send and go out by themselves when the phone reaches nomad1.</li>' +
    '<li><b>Sync only on Wi-Fi</b> (on to start) and the server address are in ⚙ › This device. <b>One server at a time</b> or <b>Keep several servers</b>; Remove from this phone deletes only the phone\'s copy.</li>' +
    '<li>A green bar says when a newer N-Messages is ready: Update.</li></ul>' },
{ id: 'adminpeople', title: 'For Admins: People and unused people', words: 'people add delete reset pin admin unused last used delete days keep',
  html: '<ul><li>⚙ › People: add people, Edit, Reset PIN, Delete (keep their messages, or delete them too), tick No PIN.</li>' +
    '<li><b>Unused people</b>: delete people who haven\'t used Nomad Messages in 365 days (30–3650). Opening the app, sending, reacting or reading counts<span class="nmapp">; a phone syncing in the background doesn\'t</span>. Admins are never deleted this way, and their messages stay for everyone else.</li>' +
    '<li>From 7 days before, Admins see a warning with <b>Keep</b>, which resets that person\'s Last used date.</li></ul>' },
{ id: 'cleanup', title: 'For Admins: Message cleanup', words: 'cleanup delete old messages pictures space',
  html: '<ul><li>⚙ › Message cleanup deletes messages and/or pictures older than 30 days … 2 years, for everyone, every night after the backup.</li>' +
    '<li>Save first tells you exactly how many will be deleted. A backup is made first. Pinned conversations can be kept.</li></ul>' },
{ id: 'backups', title: 'For Admins: Backups, import and export', words: 'backup restore export import download zip keep',
  html: '<ul><li><b>Export ▾</b>: a conversation as a web page (.zip) or text, and (Admins) a Full Backup.</li>' +
    '<li><b>Import ▾</b> (Admins): Restore Full Backup file, or a backup on nomad1. A safety backup is made first; everyone signs in again afterwards.</li>' +
    '<li>Automatic backups every night, before a restore and before a cleanup change. <b>Backups to keep: 5</b> to start.</li>' +
    '<li>Backups contain every message, picture and sound. Keep backup files private.</li></ul>' },
{ id: 'simple', title: 'Simple view (for children)', words: 'simple view child children kid switch sign out edit minutes emoji limit reactions delete',
  html: '<ul><li>An Admin ticks <b>Simple view</b> beside a person in ⚙ › 👥 People. It applies on every device they use. Admins can\'t be in Simple view.</li>' +
    '<li><b>No Switch person or Sign out</b>, and auto sign-out skips them, so a child stays on their own device.<span class="nmapp"> In N-Messages they also can\'t switch or remove servers.</span></li>' +
    '<li>They <b>can\'t delete</b> their messages or pictures. An Admin can.</li>' +
    '<li><b>Editing</b>: only for the minutes the Admin set (15 to start; 0 = no editing). The message menu shows how long is left.</li>' +
    '<li><b>Emojis</b>: up to the number the Admin set in that many minutes (20 every 10 to start). <b>Reactions count too.</b> The emoji picker shows how many are left. ' +
    'When none are left, the picker, reactions and :shortcuts are greyed out, and extra emojis typed on the keyboard are taken out of the message (the rest is sent).</li>' +
    '<li>nomad1 checks all of this too<span class="nmapp">, and N-Messages checks it offline; anything not allowed is refused when the phone syncs</span>.</li>' +
    '<li>Everything else works as usual: new chats and groups, pictures, search, export, sounds.</li></ul>' },
{ id: 'devices', title: 'Devices: whose device it is', words: 'device devices phone browser whose remove new pin admin reinstall clear',
  html: '<ul><li>nomad1 remembers every browser and phone that signs in, and whose it is: ⚙ › 👥 People › <b>📱 Devices</b> (Admins).</li>' +
    '<li>A <b>child\'s device</b> (Simple view) shows only that child on "Who\'s using this device?". If they need no PIN, it signs them straight back in. <b>🔒 Someone else…</b> needs an Admin\'s PIN.</li>' +
    '<li><span class="nmapp"><b>N-Messages</b> is remembered even after it\'s reinstalled or its data is cleared (until a factory reset). </span>A browser is remembered until its data is cleared; a private tab counts as a new device.</li>' +
    '<li>In the Devices list an Admin can change <b>whose device</b> it is, choose <b>— ask on the device —</b>, or <b>Remove</b> it. Whoever was signed in there is signed out. Devices not seen for 90 days are removed by themselves.</li>' +
    '<li>⚙ › 🔑 Sign-in › <b>Ask for an Admin\'s PIN to choose any person on a new device or browser</b> (off to start).</li></ul>' }
];
