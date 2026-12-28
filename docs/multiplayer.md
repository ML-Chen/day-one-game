# Playing together

Up to four players can share one city, each on their own phone, tablet, or computer.

**Before children play:** the players' browsers connect directly to each other, so each player's device can find out the internet address (IP address) of the others. An IP address shows roughly where someone lives. Only play with people you know. The game has no chat, voice, or names, and it never lists cities publicly.

## Joining, step by step

1. Each child needs their own phone, tablet, or computer. Four can play together, and the same Wi-Fi works best.
2. On the first device, open <https://ml-chen.github.io/day-one-game/play/> and tap **Play together**, then **My city**.
3. On every other phone or tablet, point the camera at the QR code on the first screen, open the link, and tap **Go to your friend**.
4. On a device without a camera, open the same address, tap **Play together**, then **Friend’s city**, and tap the six pictures from the first screen. Then tap **Yes** on the first device.
5. Tap **Go!** on the first device. To let someone in later, tap the faces at the top right and the code appears again.
6. If a device can't connect, tap **Try again**. A phone that locks or loses its connection rejoins by itself when the child comes back.

The first player is the host. The QR code and the invite link let someone in at once, and the six pictures always need the host's yes.

## Activities

| Activity | With friends |
|---|---|
| Walking around | Everyone goes where they like and can wave or cheer. The host's city sets the time of day. |
| Café shift | Everyone serves the same customers, and each player's arrow points to a different task. More players bring more customers. Everyone must approve the big bagel order before it goes out. Everyone gets full wages and an equal share of the tips. |
| Race to the bridge | Runners who fall behind get a tailwind of up to 18 percent. At the finish, everyone gets something silly on their head. A player who is alone races a computer-controlled friend. |
| Pigeon photos | A photo by one player goes into every friend's album. |
| Fireworks | Everyone in the city sees them. |
| Homework, other jobs, money, keys | These belong to each player. |

If someone leaves, the others keep playing. If the host leaves, another player's device takes over within seconds, and a running shift or race continues.

## Connections

The game runs without a game server. To find each other, browsers use public relays of the Nostr network, or BitTorrent trackers if those fail. The relays see players' IP addresses, but the messages they pass along are encrypted. Then every player connects directly to every other player. The host's device decides anything shared, such as who served a customer. The connections use the [Trystero](https://github.com/dmotz/trystero) library (MIT license).

Some school and office networks block direct connections. The game then offers **Try again** and **Play alone**. A relay server (TURN) would get around many of these blocks, but none is set up, because it needs an account and may cost money: Cloudflare's is free up to 1,000 GB a month, then $0.05 per GB. To add one, set `relayUrl` in `play/net.js`.

## Known limits

- A player whose device can't connect directly to the host's device can't join.
- If all the Nostr relays are down, joining takes about 20 seconds.
- The game checks every message, so a player with a modified game can't send text or pictures or move other players. A host with a modified game can still spoil a shift or a race.
- We've tested joining over the public relays with two browsers on one computer. We haven't yet tested two different networks, Safari, or Firefox.
