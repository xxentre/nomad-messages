/* Nomad Messages 1.2.1 — Help topics (built into the page, so they work offline in N-Messages). */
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
    '<li><b>Seen by</b>: small round faces under a message show who has read up to there.</li>' +
    '<li><b>Radio marks</b> beside the time, in chats that go over a radio: 🕓📡 waiting · 📡 sent · ✓📡 delivered · ⚠️📡 not confirmed (click to send again) · 📡✕ stayed on nomad1. A chat on both Meshtastic and MeshCore can show two marks: hover to see which network each one is.</li></ul>' },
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
    '<li><b>Off</b>: Admins see only the chats they are in. Other direct messages and groups don\'t show at all for Admins: not in the list, search, counts, export or ⚙ › 📡 Radios, and they can\'t be opened, renamed or deleted by an Admin.</li>' +
    '<li>Turning it back <b>on</b> shows everything again. Nothing is deleted either way.</li>' +
    '<li><b>It is not encryption.</b> Messages are still saved on nomad1 and in backup files, so anyone who can sign in to nomad1 itself (SSH) or has a backup file can still read them. Keep nomad1 and your backup files safe.</li>' +
    '<li>Everyone can see the rule in force: it is written on the sign-in screen and in ❓ › ℹ️ About.</li></ul>' },
{ id: 'mesh', title: '📡 Radios: Meshtastic and MeshCore', words: 'radio radios meshtastic meshcore lora mesh base usb bridge t1000 node off grid hop range connect address port 4403 4404 antenna both neither switch',
  html: '<ul><li>Nomad Messages can use a <b>LoRa radio</b> plugged into nomad1 by USB (the <b>base radio</b>). People out of Wi-Fi range then still talk in the same chats, from the radio app on their phone with their own radio.</li>' +
    '<li>It works with two kinds of radio network: <b>Meshtastic</b> and <b>MeshCore</b>. They run on the same radios (like the T1000-E) but can\'t talk to each other, and <b>one radio runs one of them at a time</b> (you choose by flashing its firmware).</li>' +
    '<li>⚙ › <b>📡 Radios</b> has a box for each. Each has its own <b>Use this radio</b> tick box, so you can use:<ul><li><b>Meshtastic only</b> (one base radio, port 4403),</li><li><b>MeshCore only</b> (one base radio, port 4404),</li><li><b>both</b> (two base radios, each with its own nomad-mesh-bridge), or</li><li><b>neither</b>: everything works the same without a radio.</li></ul></li>' +
    '<li>Both are <b>off</b> to start. Only chats marked <b>📡</b> go over a radio.</li>' +
    '<li><b>Turning one on</b>: tick <b>Use this radio</b>, leave the address as <b>auto</b> and Save. The box turns 🟢 <b>Connected to</b> the base radio within a few seconds. <b>🔌 Test</b> checks something answers. <b>auto</b> means nomad1 itself, where <b>nomad-mesh-bridge</b> passes the USB radio on (see the install directions).</li>' +
    '<li><b>Switching networks</b> (for example from Meshtastic to MeshCore): reflash the radios, then untick one box and tick the other. Chats, messages and people stay. Radio messages already in your chats stay too.</li>' +
    '<li>🔴 <b>Not connected</b>: check the radio is plugged in and its bridge is running (<code>sudo docker ps</code> on nomad1). Messages wait (🕓📡) and go out when it\'s back.</li>' +
    '<li>The bridge only lets <b>Docker apps on nomad1</b> connect, so other computers on the network can\'t use a base radio (<code>ALLOW=</code> adds a trusted address; see the install directions).</li>' +
    '<li>Put each base radio\'s antenna as high as you can. See also <b>Meshtastic or MeshCore?</b> and <b>MeshCore: setting it up</b>.</li></ul>' },
{ id: 'meshchats', title: '📡 Which chats go over each radio', words: 'meshtastic meshcore radio channel everyone group direct message dm split long picture delivered ack failed retry kids simple waiting marks',
  html: '<p>Each network that\'s on has its own choice for each chat (⚙ › 📡 Radios › 💬 Chats, or the chat\'s ⓘ › 📡 Radios). A network that\'s off doesn\'t show.</p>' +
    '<table class="list"><tr><th>Chat</th><th>Choices (for each network)</th><th>To start</th></tr>' +
    '<tr><td>Everyone</td><td>Keep on nomad1 only · a channel</td><td>Meshtastic: channel 0 · MeshCore: Keep on nomad1</td></tr>' +
    '<tr><td>A group</td><td>Keep on nomad1 only · a channel · Send to each member\'s own radio</td><td>Keep on nomad1</td></tr>' +
    '<tr><td>A direct message</td><td>Yes, when one of you has a radio on that network · Keep on nomad1 only</td><td>Yes</td></tr></table>' +
    '<ul><li><b>A channel</b>: everyone with that channel on their radio sees it, as "Name: message". One chat per channel on each network. <b>Public channels can be read by strangers</b>: Meshtastic\'s default LongFast, and MeshCore\'s Public channel (usually channel 0). For family only, use a private channel on all your radios.</li>' +
    '<li><b>Each member\'s own radio</b>: each person gets their own direct message, "[Group] Name: …", encrypted for their radio only. Replies sent from a member\'s radio are passed on to the other members\' radios too, but not back to the radio they came from.</li>' +
    '<li>A chat can use <b>both networks</b> at once: see <b>Passing messages between networks</b>.</li>' +
    '<li>A chat that goes over a radio shows <b>📡</b> under its name, and a counter under the message box. A radio message holds about <b>200 bytes on Meshtastic</b> and about <b>150 on MeshCore</b> (a little less on a MeshCore channel, because the base radio\'s name goes in front), your name included. Longer messages go out as (1/3) (2/3) (3/3).</li>' +
    '<li><b>Pictures</b> go as "[📷 picture]". <b>Edits, deletes and reactions</b> stay on nomad1 (a radio message can\'t be taken back).</li>' +
    '<li>Beside the time: <b>🕓📡</b> waiting for the radio · <b>📡</b> sent · <b>✓📡</b> delivered · <b>⚠️📡</b> not confirmed (click it to send again) · <b>📡✕</b> stayed on nomad1. A chat on both networks can show two marks; hover to see which is which. MeshCore <b>channel</b> messages get no delivery confirmation, so they stay at 📡. Messages that came in over a radio show <b>· 📡</b>.</li>' +
    '<li><b>Children</b> (Simple view) read radio messages, but their own stay on nomad1 unless an Admin ticks <b>Children can send over the radio</b>.</li></ul>' },
{ id: 'meshcore', title: '📡 MeshCore: setting it up', words: 'meshcore companion usb bluetooth ble flash flasher firmware web app phone channel public hashtag private advert 4404 bridge region frequency preset',
  html: '<ul><li><b>People\'s radios</b> (for example the T1000-E): flash <b>Companion Bluetooth</b> firmware with the <b>MeshCore Web Flasher</b> (in Chrome or Edge on a computer, by USB), and use the <b>MeshCore</b> app on the phone.</li>' +
    '<li><b>The base radio</b> on nomad1: flash <b>Companion USB</b> firmware (it talks to nomad1 over the USB cable, not Bluetooth).</li>' +
    '<li><b>Same radio settings on every radio</b>: the same frequency, bandwidth, spreading factor and coding rate (the MeshCore app has region presets, for example USA). ⚙ › 📡 Radios › MeshCore shows the base radio\'s settings once it\'s connected.</li>' +
    '<li>On nomad1, MeshCore\'s base radio gets <b>its own nomad-mesh-bridge</b>, on port <b>4404</b> (Meshtastic\'s uses 4403). See Step 10B in the install directions.</li>' +
    '<li>Then ⚙ › 📡 Radios › <b>MeshCore</b>: tick <b>Use this radio</b>, address <b>auto</b>, port <b>4404</b>, Save.</li>' +
    '<li><b>Adverts</b>: a MeshCore radio only knows another radio after hearing its Advert. Send one from each radio, and press <b>📣 Send an Advert</b> for the base radio. See <b>Adverts</b>.</li>' +
    '<li><b>Channels and privacy</b>:<ul><li><b>Public</b> (usually channel 0): its key is known to everyone, so anyone nearby can read and write.</li><li><b>Hashtag channels</b> (like <code>#ourfamily</code>): the key comes from the name, so anyone who guesses the name can join. Pick a name that\'s hard to guess.</li><li><b>Private channels</b>: a random key you share by QR code. Best for family.</li><li>MeshCore\'s channel encryption (AES-128) is lighter than Meshtastic\'s. <b>Direct messages</b> are encrypted for one contact.</li></ul></li>' +
    '<li>Everyone is <b>not</b> linked to a MeshCore channel to start (so it never lands on Public by mistake): pick your private channel in 💬 Chats.</li></ul>' },
{ id: 'meshadvert', title: '📣 Adverts: why a MeshCore radio doesn\'t show up', words: 'meshcore advert adverts contact contacts missing not listed zero hop flood announce not a contact direct message failed',
  html: '<ul><li>A MeshCore radio announces itself with an <b>Advert</b>: its name, its key and (if it shares it) its location. Other radios add it to their <b>Contacts</b> when they hear it.</li>' +
    '<li>⚙ › 📡 Radios › MeshCore › <b>📻 Radios</b> lists the base radio\'s contacts. A radio shows there, and can get <b>direct messages</b>, only after the base radio has heard its Advert.</li>' +
    '<li><b>From a radio</b>: in the MeshCore app, use <b>Advert</b>. <b>Zero hop</b> reaches only radios in direct range; <b>Flood</b> goes across the whole mesh. Use Flood if the base radio is far away.</li>' +
    '<li><b>From the base radio</b>: ⚙ › 📡 Radios › MeshCore › <b>📣 Send an Advert</b>, so your radios add the base radio (you need it as a contact to send it a link code or a direct message).</li>' +
    '<li>Send an Advert again after you rename a radio, change its location sharing, or reflash it.</li>' +
    '<li><b>⚠️📡 "not a contact on the base radio yet"</b> beside a message means that radio\'s Advert hasn\'t been heard. Send an Advert from it, then click the mark to send again.</li>' +
    '<li>Repeaters and room servers show in the list too; you don\'t need to match them to anyone.</li></ul>' },
{ id: 'meshchoose', title: '⚖️ Meshtastic or MeshCore?', words: 'meshtastic meshcore compare which better choose difference hops repeater room server community encryption switch',
  html: '<p>Both run on the same radios and do the same job here. They can\'t talk to each other, so <b>everyone you want to reach must use the same one</b> (or you run both, with two base radios).</p><ul>' +
    '<li><b>How messages travel</b>: on Meshtastic every radio passes messages on, up to 7 hops (3 to start). On MeshCore only <b>repeaters</b> pass messages on (up to 64 hops), and direct messages learn a path, so a busy area gets less crowded. MeshCore needs a repeater placed high up to cover a big area; Meshtastic works more by itself.</li>' +
    '<li><b>Missed messages</b>: MeshCore has <b>room servers</b> that keep messages for people who were away. Nomad Messages can do something similar for both networks: see <b>Catch-up</b>.</li>' +
    '<li><b>Who\'s around</b>: Meshtastic has the bigger community in most of the US; in some cities MeshCore is more common. Use what your area, family or group uses.</li>' +
    '<li><b>Encryption</b>: Meshtastic channels use AES-256; MeshCore channels use AES-128 with a short check. Direct messages are encrypted per radio on both (Meshtastic firmware 2.5 and newer).</li>' +
    '<li><b>Switching</b>: reflash the radios, then in ⚙ › 📡 Radios untick one network and tick the other. Nothing in Nomad Messages is lost; people link their radios again.</li></ul>' },
{ id: 'meshrelay', title: '🔀 Passing messages between networks', words: 'both networks meshtastic meshcore relay pass on forward bridge cross airtime loop',
  html: '<ul><li>When a chat goes over <b>both</b> Meshtastic and MeshCore, a message that arrives from a radio on one network is <b>also sent out on the other</b>, as "Name: message" (or "[Group] Name: …" for "each member\'s own radio"). Everyone in the chat gets it, whichever radio they carry.</li>' +
    '<li>It\'s <b>never sent back to the network it came from</b>, and passed-on messages are never passed on again, so nothing goes round in circles.</li>' +
    '<li>Messages written in the app go out on both networks anyway.</li>' +
    '<li><b>Airtime</b>: each message from a radio is sent once more on the other network. Keep radio chats short.</li>' +
    '<li>Messages from <b>children</b> (Simple view) are passed on only if an Admin ticked <b>Children can send over the radio</b>.</li>' +
    '<li>A chat on only one network is never passed on to the other.</li></ul>' },
{ id: 'meshcatch', title: '🔁 Catch-up for radios that come back in range', words: 'catch up catchup missed messages away back in range room server store forward resend limit minutes hours airtime',
  html: '<ul><li>⚙ › 📡 Radios › <b>🔁 Catch up radios that come back in range</b>. It\'s <b>off</b> to start and works the same on both networks.</li>' +
    '<li><b>When</b>: a radio linked to a person is heard again after not being heard for at least <b>30 minutes</b> (you can change this).</li>' +
    '<li><b>What it sends</b>: messages in that person\'s radio chats (direct messages, groups sent to each member\'s radio, and channel chats) that went out over the radio while it wasn\'t heard. They go to that radio as <b>direct messages</b>, oldest first, starting with "📬 You missed 4 messages".</li>' +
    '<li><b>What it skips</b>: messages the radio already confirmed (✓📡), messages the person sent themselves, and messages that never went over that network.</li>' +
    '<li><b>Limits</b>: at most <b>10</b> messages, and none older than <b>2 hours</b>. If there are more, it sends the newest ones and the last line says "…and 7 more: open Nomad Messages".</li>' +
    '<li>At most once every 30 minutes per radio (the same number as "away"), so a radio drifting in and out of range doesn\'t get the same messages twice.</li>' +
    '<li><b>Airtime</b>: every caught-up message is sent again over the air. Keep the numbers small.</li>' +
    '<li>People who unticked <b>Send my chats to my radios too</b> aren\'t caught up.</li></ul>' },
{ id: 'meshpos', title: '🧭 Radio positions on Nomad Navigator\'s map', words: 'position gps map navigator location where share key trail battery meshtastic meshcore advert',
  html: '<ul><li><b>Meshtastic</b>: Nomad Messages listens to the <b>position reports</b> radios send over the mesh, and the last positions the base radio knows when it connects.</li>' +
    '<li><b>MeshCore</b>: positions come from <b>Adverts that carry a location</b> (in the MeshCore app, turn on sharing your location in Adverts, then send an Advert).</li>' +
    '<li>⚙ › 📡 Radios › <b>🧭 Share radio positions with Nomad Navigator</b>: press <b>Make one</b>, <b>📋 Copy</b>, tick the box and <b>Save</b>. Paste the same key in Nomad Navigator (⚙ › Admin › 📡 Radio positions › Shared key). Nomad Navigator chooses who can see them. One key covers both networks.</li>' +
    '<li>Meshtastic: set <b>position precision</b> to full on your private channel, or the dot shows only a rough area. A dot moves as often as the radio sends its position (Position › broadcast interval / smart position).</li>' +
    '<li>MeshCore: a dot moves when the radio sends a new Advert.</li>' +
    '<li><b>No position (—)</b>: no GPS fix yet (take it outside for a few minutes), position sharing is off, or (MeshCore) no Advert with a location has been heard.</li>' +
    '<li>The <b>Position</b> column in each network\'s 📻 Radios list shows when each radio last sent one. Up to 3 days of each radio\'s trail is kept on nomad1. Positions aren\'t in backups.</li></ul>' },
{ id: 'myradio', title: '📡 My radios: link them, and write from them', words: 'my radio radios link code meshtastic meshcore app reply @ # name group inbox unlink t1000 phone',
  html: '<ul><li>You can link <b>one radio on each network</b> that\'s on (Meshtastic and MeshCore).</li>' +
    '<li>⚙ › 👤 My profile › <b>📡 My radios › Link my radio</b> shows a 4-digit code. Send it from <b>your</b> radio as a <b>direct message to that network\'s base radio</b>:<ul><li><b>Meshtastic</b>: in the Meshtastic app, find the base radio in the node list.</li><li><b>MeshCore</b>: in the MeshCore app, open the base radio in Contacts (not there? see <b>Adverts</b>).</li></ul>Your radio answers "✓ … this radio is now (your name)". The code works on either network for 15 minutes. An Admin can also match radios in ⚙ › 📡 Radios › 📻 Radios.</li>' +
    '<li>Then your radio messages show under your name and picture, and your direct messages (and groups set to "each member\'s own radio") reach your radios. Untick <b>Send my chats to my radios too</b> if you don\'t want that.</li>' +
    '<li><b>Writing from a radio</b> (a direct message to the base radio), the same on both networks:<ul><li><code>@Mom on my way</code> goes to your direct message with Mom.</li><li><code>#Camping fire at 8</code> goes to the Camping group.</li><li>Anything else is a <b>reply</b>: it goes to the chat that last sent your radio a message (for 60 minutes to start). In a group, the others get it on their radios too.</li><li>If there\'s none, it goes to a <b>📡 (your name)</b> chat with the Admins, and the radio gets a short tip.</li></ul></li>' +
    '<li>On a radio <b>channel</b>, just type: it shows in the chat linked to that channel.</li>' +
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
    '<li>From 7 days before, Admins see a warning with <b>Keep</b>, which resets that person\'s Last used date.</li>' +
    '<li><b>📡 radio people</b> (radios nobody matched, from Meshtastic or MeshCore) aren\'t in this list and are never deleted as unused. They\'re in ⚙ › 📡 Radios › 📻 Radios, where you can match them to someone or make them a full person.</li></ul>' },
{ id: 'cleanup', title: 'For Admins: Message cleanup', words: 'cleanup delete old messages pictures space',
  html: '<ul><li>⚙ › Message cleanup deletes messages and/or pictures older than 30 days … 2 years, for everyone, every night after the backup.</li>' +
    '<li>Save first tells you exactly how many will be deleted. A backup is made first. Pinned conversations can be kept.</li></ul>' },
{ id: 'backups', title: 'For Admins: Backups, import and export', words: 'backup restore export import download zip keep',
  html: '<ul><li><b>Export ▾</b>: a conversation as a web page (.zip) or text, and (Admins) a Full Backup.</li>' +
    '<li><b>Import ▾</b> (Admins): Restore Full Backup file, or a backup on nomad1. A safety backup is made first; everyone signs in again afterwards.</li>' +
    '<li>Automatic backups every night, before a restore and before a cleanup change. <b>Backups to keep: 5</b> to start.</li>' +
    '<li>Backups also keep the radio settings for Meshtastic and MeshCore, which chats go over them, who each radio belongs to, and catch-up. Radio positions and the base radios\' own keys (kept inside the radios) are not in backups.</li>' +
    '<li>Backups contain every message, picture and sound. Keep backup files private.</li></ul>' },
{ id: 'simple', title: 'Simple view (for children)', words: 'simple view child children kid switch sign out edit minutes emoji limit reactions delete',
  html: '<ul><li>An Admin ticks <b>Simple view</b> beside a person in ⚙ › 👥 People. It applies on every device they use. Admins can\'t be in Simple view.</li>' +
    '<li><b>No Switch person or Sign out</b>, and auto sign-out skips them, so a child stays on their own device.<span class="nmapp"> In N-Messages they also can\'t switch or remove servers.</span></li>' +
    '<li>They <b>can\'t delete</b> their messages or pictures. An Admin can.</li>' +
    '<li><b>Editing</b>: only for the minutes the Admin set (15 to start; 0 = no editing). The message menu shows how long is left.</li>' +
    '<li><b>Emojis</b>: up to the number the Admin set in that many minutes (20 every 10 to start). <b>Reactions count too.</b> The emoji picker shows how many are left. ' +
    'When none are left, the picker, reactions and :shortcuts are greyed out, and extra emojis typed on the keyboard are taken out of the message (the rest is sent).</li>' +
    '<li>nomad1 checks all of this too<span class="nmapp">, and N-Messages checks it offline; anything not allowed is refused when the phone syncs</span>.</li>' +
    '<li><b>Radios</b> (Meshtastic and MeshCore): they read radio messages, but their own messages stay on nomad1 (📡✕) and aren\'t passed on between networks, unless an Admin ticks ⚙ › 📡 Radios › <b>Children can send over the radio</b>.</li>' +
    '<li>Everything else works as usual: new chats and groups, pictures, search, export, sounds.</li></ul>' },
{ id: 'devices', title: 'Devices: whose device it is', words: 'device devices phone browser whose remove new pin admin reinstall clear',
  html: '<ul><li>nomad1 remembers every browser and phone that signs in, and whose it is: ⚙ › 👥 People › <b>📱 Devices</b> (Admins).</li>' +
    '<li>A <b>child\'s device</b> (Simple view) shows only that child on "Who\'s using this device?". If they need no PIN, it signs them straight back in. <b>🔒 Someone else…</b> needs an Admin\'s PIN.</li>' +
    '<li><span class="nmapp"><b>N-Messages</b> is remembered even after it\'s reinstalled or its data is cleared (until a factory reset). </span>A browser is remembered until its data is cleared; a private tab counts as a new device.</li>' +
    '<li>In the Devices list an Admin can change <b>whose device</b> it is, choose <b>— ask on the device —</b>, or <b>Remove</b> it. Whoever was signed in there is signed out. Devices not seen for 90 days are removed by themselves.</li>' +
    '<li>⚙ › 🔑 Sign-in › <b>Ask for an Admin\'s PIN to choose any person on a new device or browser</b> (off to start).</li></ul>' }
];
